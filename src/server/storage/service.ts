import { createHash, randomUUID } from "node:crypto";
import { getRepo } from "@/server/repo";
import { recordAudit } from "@/server/repo/audit";
import type { Db } from "@/server/repo/types";
import type { DocumentRecord, DocumentType, RetentionClass, User } from "@/domain/types";
import { decryptDocument, documentKek, encryptDocument } from "./crypto";
import { LocalBlobStore, type BlobStore } from "./local";
import { S3BlobStore } from "./s3";
import { malwareScanner } from "./scanner";
import { defaultRetentionClass, isDeletable, retentionUntil } from "./retention";

export const MAX_DOCUMENT_BYTES = 15 * 1024 * 1024;

export class DocumentError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "DocumentError";
  }
}

const ALLOWED_MIME: Record<string, { ext: string; magic: number[] }> = {
  "application/pdf": { ext: "pdf", magic: [0x25, 0x50, 0x44, 0x46] },
  "image/jpeg": { ext: "jpg", magic: [0xff, 0xd8, 0xff] },
  "image/png": { ext: "png", magic: [0x89, 0x50, 0x4e, 0x47] },
};

function sniffMatches(mime: string, bytes: Buffer): boolean {
  const spec = ALLOWED_MIME[mime];
  if (!spec) return false;
  if (bytes.length < spec.magic.length) return false;
  return spec.magic.every((value, index) => bytes[index] === value);
}

function sha256Bytes(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function sanitiseFilename(name: string): string {
  return name.replace(/[^\w.\- ]/g, "_").slice(0, 120) || "document";
}

let store: BlobStore | null = null;

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required when DOCUMENT_STORAGE=s3`);
  return value;
}

export function blobStore(): BlobStore {
  if (!store) {
    if (process.env.DOCUMENT_STORAGE === "s3") {
      store = new S3BlobStore({
        bucket: requiredEnv("S3_BUCKET"),
        region: process.env.S3_REGION ?? "auto",
        endpoint: requiredEnv("S3_ENDPOINT"),
        accessKeyId: requiredEnv("S3_ACCESS_KEY_ID"),
        secretAccessKey: requiredEnv("S3_SECRET_ACCESS_KEY"),
        forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
      });
    } else {
      store = new LocalBlobStore(process.env.DOCUMENT_STORAGE_DIR ?? ".data/documents");
    }
  }
  return store;
}

/** Test helper. */
export function resetBlobStore(): void {
  store = null;
}

function ownsVehicle(db: Db, vehicleId: string, userId: string): boolean {
  const listing = db.listings.find((l) => l.vehicleId === vehicleId);
  if (listing?.sellerId === userId) return true;
  const deal = listing ? db.deals.find((d) => d.listingId === listing.id) : undefined;
  return Boolean(deal && (deal.buyerId === userId || deal.sellerId === userId));
}

function canAccess(record: DocumentRecord, actor: User, db: Db): boolean {
  if (actor.role === "ADMIN" || actor.role === "ATTORNEY") return true;
  if (record.ownerType === "USER") return record.ownerId === actor.id;
  if (record.ownerType === "DEAL") {
    const deal = db.deals.find((d) => d.id === record.ownerId);
    return Boolean(deal && (deal.buyerId === actor.id || deal.sellerId === actor.id));
  }
  return ownsVehicle(db, record.ownerId, actor.id);
}

export interface UploadDocumentInput {
  actor: User;
  ownerType: DocumentRecord["ownerType"];
  ownerId: string;
  type: DocumentType;
  filename: string;
  mimeType: string;
  bytes: Buffer;
  retentionClass?: RetentionClass;
  legalHold?: boolean;
}

export interface UploadDocumentResult {
  record: DocumentRecord;
  rejected: boolean;
}

export async function uploadDocument(
  input: UploadDocumentInput,
): Promise<UploadDocumentResult> {
  const { bytes } = input;
  if (bytes.length === 0) throw new DocumentError("File is empty", 400);
  if (bytes.length > MAX_DOCUMENT_BYTES) throw new DocumentError("File is larger than 15 MB", 413);
  if (!ALLOWED_MIME[input.mimeType]) {
    throw new DocumentError("Only PDF, JPEG and PNG documents are accepted", 415);
  }
  if (!sniffMatches(input.mimeType, bytes)) {
    throw new DocumentError("File content does not match its type", 415);
  }

  const repo = await getRepo();
  const db = await repo.loadAll();

  const authorised =
    input.actor.role === "ADMIN" ||
    (input.ownerType === "USER" && input.ownerId === input.actor.id) ||
    (input.ownerType === "VEHICLE" && ownsVehicle(db, input.ownerId, input.actor.id)) ||
    (input.ownerType === "DEAL" &&
      db.deals.some(
        (d) => d.id === input.ownerId && (d.buyerId === input.actor.id || d.sellerId === input.actor.id),
      ));
  if (!authorised) throw new DocumentError("You cannot attach a document to that record", 403);

  const now = new Date().toISOString();
  const id = `doc_${randomUUID()}`;
  const contentSha256 = sha256Bytes(bytes);
  const retentionClass = input.retentionClass ?? defaultRetentionClass(input.type);
  const filename = sanitiseFilename(input.filename);

  const scan = await malwareScanner().scan(bytes, filename, input.mimeType);

  if (!scan.clean) {
    const record: DocumentRecord = {
      id,
      ownerType: input.ownerType,
      ownerId: input.ownerId,
      type: input.type,
      storageKey: "",
      sha256: contentSha256,
      contentSha256,
      status: "REJECTED",
      scanStatus: scan.verdict,
      retentionClass,
      legalHold: input.legalHold,
      uploadedAt: now,
      mimeType: input.mimeType,
      sizeBytes: bytes.length,
    };
    await repo.transaction(async (tx) => {
      await tx.insert("documents", record);
      await recordAudit(
        tx,
        {
          actorId: input.actor.id,
          actorRole: input.actor.role,
          action: "DOCUMENT_REJECTED",
          entityType: "DOCUMENT",
          entityId: id,
          metadata: { verdict: scan.verdict, detail: scan.detail, filename },
        },
        now,
      );
    });
    return { record, rejected: true };
  }

  const { ciphertext, encryption } = encryptDocument(bytes, documentKek());
  const storageKey = `documents/${now.slice(0, 4)}/${now.slice(5, 7)}/${id}.enc`;
  await blobStore().put(storageKey, ciphertext);

  const record: DocumentRecord = {
    id,
    ownerType: input.ownerType,
    ownerId: input.ownerId,
    type: input.type,
    storageKey,
    sha256: contentSha256,
    contentSha256,
    status: "PENDING_REVIEW",
    scanStatus: "CLEAN",
    retentionClass,
    legalHold: input.legalHold,
    uploadedAt: now,
    mimeType: input.mimeType,
    sizeBytes: bytes.length,
    encryption,
  };

  try {
    await repo.transaction(async (tx) => {
      await tx.insert("documents", record);
      await recordAudit(
        tx,
        {
          actorId: input.actor.id,
          actorRole: input.actor.role,
          action: "DOCUMENT_UPLOADED",
          entityType: "DOCUMENT",
          entityId: id,
          metadata: { filename, mimeType: input.mimeType, sizeBytes: bytes.length, retentionClass },
        },
        now,
      );
    });
  } catch (error) {
    await blobStore().delete(storageKey);
    throw error;
  }

  return { record, rejected: false };
}

export async function listDocuments(
  ownerType: DocumentRecord["ownerType"],
  ownerId: string,
  actor: User,
): Promise<DocumentRecord[]> {
  const repo = await getRepo();
  const db = await repo.loadAll();
  return db.documents.filter(
    (d) => d.ownerType === ownerType && d.ownerId === ownerId && !d.deletedAt && canAccess(d, actor, db),
  );
}

export async function readDocument(
  id: string,
  actor: User,
): Promise<{ record: DocumentRecord; bytes: Buffer }> {  const repo = await getRepo();
  const db = await repo.loadAll();
  const record = db.documents.find((d) => d.id === id);
  if (!record || record.deletedAt) throw new DocumentError("Document not found", 404);
  if (!canAccess(record, actor, db)) throw new DocumentError("Not allowed", 403);
  if (!record.encryption) throw new DocumentError("Document has no encrypted content", 409);

  const ciphertext = await blobStore().get(record.storageKey);
  let bytes: Buffer;
  try {
    bytes = decryptDocument(ciphertext, record.encryption, documentKek());
  } catch {
    throw new DocumentError("Document failed its integrity check", 409);
  }
  if (record.contentSha256 && sha256Bytes(bytes) !== record.contentSha256) {
    throw new DocumentError("Document failed its integrity check", 409);
  }

  await recordAudit(
    repo,
    {
      actorId: actor.id,
      actorRole: actor.role,
      action: "DOCUMENT_ACCESSED",
      entityType: "DOCUMENT",
      entityId: record.id,
      metadata: { type: record.type },
    },
    new Date().toISOString(),
  );

  return { record, bytes };
}

export async function deleteDocument(
  id: string,
  actor: User,
  now = new Date(),
): Promise<DocumentRecord> {
  const repo = await getRepo();
  const db = await repo.loadAll();
  const record = db.documents.find((d) => d.id === id);
  if (!record || record.deletedAt) throw new DocumentError("Document not found", 404);
  if (actor.role !== "ADMIN" && !canAccess(record, actor, db)) {
    throw new DocumentError("Not allowed", 403);
  }
  if (record.legalHold) throw new DocumentError("Document is under legal hold", 409);
  if (!isDeletable(record, now)) {
    const until = retentionUntil(record);
    throw new DocumentError(
      until ? `Retained until ${until.toISOString()}` : "Retention does not permit deletion",
      409,
    );
  }

  await blobStore().delete(record.storageKey);
  const deletedAt = now.toISOString();
  await repo.transaction(async (tx) => {
    await tx.update("documents", record.id, { deletedAt });
    await recordAudit(
      tx,
      {
        actorId: actor.id,
        actorRole: actor.role,
        action: "DOCUMENT_DELETED",
        entityType: "DOCUMENT",
        entityId: record.id,
      },
      deletedAt,
    );
  });

  return { ...record, deletedAt };
}
