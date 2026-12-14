import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getRepo, resetRepo } from "@/server/repo";
import { buildSeed } from "@/server/seed";
import type { User } from "@/domain/types";
import {
  DocumentError,
  blobStore,
  deleteDocument,
  readDocument,
  resetBlobStore,
  uploadDocument,
} from "./service";
import { decryptDocument, encryptDocument } from "./crypto";
import { isDeletable } from "./retention";

const KEK = Buffer.alloc(32, 7).toString("base64");
const PDF = Buffer.from("%PDF-1.7\nhello shedrive\n");

function seedUsers(): { seller: User; other: User } {
  const seed = buildSeed();
  return {
    seller: seed.users.find((u) => u.id === "usr_thandi")!,
    other: seed.users.find((u) => u.id === "usr_lerato")!,
  };
}

beforeEach(async () => {
  delete process.env.DATABASE_URL;
  process.env.DOCUMENT_ENCRYPTION_KEY = KEK;
  process.env.DOCUMENT_STORAGE_DIR = await mkdtemp(join(tmpdir(), "shedrive-docs-"));
  resetRepo();
  resetBlobStore();
});

test("encryption round-trips and detects tampering", () => {
  const kek = Buffer.from(KEK, "base64");
  const { ciphertext, encryption } = encryptDocument(PDF, kek);
  const decrypted = decryptDocument(ciphertext, encryption, kek);
  assert.deepEqual(decrypted, PDF);

  const tampered = Buffer.from(ciphertext);
  tampered[0] = tampered[0]! ^ 0xff;
  assert.throws(() => decryptDocument(tampered, encryption, kek));
});

test("uploads are scanned, encrypted at rest and readable by the owner", async () => {
  const { seller } = seedUsers();
  const result = await uploadDocument({
    actor: seller,
    ownerType: "USER",
    ownerId: seller.id,
    type: "ID",
    filename: "id.pdf",
    mimeType: "application/pdf",
    bytes: PDF,
  });

  assert.equal(result.rejected, false);
  assert.equal(result.record.scanStatus, "CLEAN");
  assert.ok(result.record.encryption);
  assert.equal(result.record.retentionClass, "FICA");

  const raw = await readFile(join(process.env.DOCUMENT_STORAGE_DIR!, result.record.storageKey));
  assert.equal(raw.includes(Buffer.from("hello shedrive")), false, "plaintext must not hit disk");

  const read = await readDocument(result.record.id, seller);
  assert.deepEqual(read.bytes, PDF);
});

test("the EICAR test file is rejected and no blob is written", async () => {
  const { seller } = seedUsers();
  const infected = Buffer.concat([PDF, Buffer.from("\nEICAR-STANDARD-ANTIVIRUS-TEST-FILE")]);

  const result = await uploadDocument({
    actor: seller,
    ownerType: "USER",
    ownerId: seller.id,
    type: "ID",
    filename: "eicar.pdf",
    mimeType: "application/pdf",
    bytes: infected,
  });

  assert.equal(result.rejected, true);
  assert.equal(result.record.status, "REJECTED");
  assert.equal(result.record.scanStatus, "INFECTED");
  assert.equal(result.record.storageKey, "");
});

test("another member cannot read the document", async () => {
  const { seller, other } = seedUsers();
  const result = await uploadDocument({
    actor: seller,
    ownerType: "USER",
    ownerId: seller.id,
    type: "ID",
    filename: "id.pdf",
    mimeType: "application/pdf",
    bytes: PDF,
  });

  await assert.rejects(
    () => readDocument(result.record.id, other),
    (error: unknown) => error instanceof DocumentError && error.status === 403,
  );
});

test("a tampered blob fails the integrity check", async () => {
  const { seller } = seedUsers();
  const result = await uploadDocument({
    actor: seller,
    ownerType: "USER",
    ownerId: seller.id,
    type: "ID",
    filename: "id.pdf",
    mimeType: "application/pdf",
    bytes: PDF,
  });

  const path = join(process.env.DOCUMENT_STORAGE_DIR!, result.record.storageKey);
  const blob = await readFile(path);
  blob[blob.length - 1] = blob[blob.length - 1]! ^ 0xff;
  await writeFile(path, blob);

  await assert.rejects(
    () => readDocument(result.record.id, seller),
    (error: unknown) => error instanceof DocumentError && error.status === 409,
  );
});

test("rejects a file whose content does not match its MIME type", async () => {
  const { seller } = seedUsers();
  await assert.rejects(
    () =>
      uploadDocument({
        actor: seller,
        ownerType: "USER",
        ownerId: seller.id,
        type: "ID",
        filename: "fake.pdf",
        mimeType: "application/pdf",
        bytes: Buffer.from("not a pdf"),
      }),
    (error: unknown) => error instanceof DocumentError && error.status === 415,
  );
});

test("retention blocks deletion until the period expires", async () => {
  const { seller } = seedUsers();
  const result = await uploadDocument({
    actor: seller,
    ownerType: "USER",
    ownerId: seller.id,
    type: "ID",
    filename: "id.pdf",
    mimeType: "application/pdf",
    bytes: PDF,
  });

  await assert.rejects(
    () => deleteDocument(result.record.id, seller),
    (error: unknown) => error instanceof DocumentError && error.status === 409,
  );

  const repo = await getRepo();
  const sixYearsAgo = new Date(Date.now() - 6 * 365 * 86_400_000).toISOString();
  await repo.update("documents", result.record.id, { uploadedAt: sixYearsAgo });

  const deleted = await deleteDocument(result.record.id, seller);
  assert.ok(deleted.deletedAt);
  assert.equal(await blobStore().exists(result.record.storageKey), false);
});

test("legal hold overrides an expired retention period", async () => {
  const { seller } = seedUsers();
  const result = await uploadDocument({
    actor: seller,
    ownerType: "USER",
    ownerId: seller.id,
    type: "SALE_AGREEMENT",
    filename: "deal.pdf",
    mimeType: "application/pdf",
    bytes: PDF,
    retentionClass: "DEAL",
    legalHold: true,
  });

  const repo = await getRepo();
  const old = new Date(Date.now() - 10 * 365 * 86_400_000).toISOString();
  await repo.update("documents", result.record.id, { uploadedAt: old });

  await assert.rejects(
    () => deleteDocument(result.record.id, seller),
    (error: unknown) => error instanceof DocumentError && error.status === 409,
  );
});

test("retention helper computes the boundary", () => {
  const old = new Date(Date.now() - 6 * 365 * 86_400_000).toISOString();
  const fresh = new Date().toISOString();
  assert.equal(isDeletable({ retentionClass: "FICA", uploadedAt: fresh }), false);
  assert.equal(isDeletable({ retentionClass: "FICA", uploadedAt: old }), true);
  assert.equal(
    isDeletable({ retentionClass: "FICA", uploadedAt: old, legalHold: true }),
    false,
  );
});
