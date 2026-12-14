import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getRepo, resetRepo } from "@/server/repo";
import { buildSeed } from "@/server/seed";
import {
  blobStore,
  resetBlobStore,
  uploadDocument,
} from "@/server/storage/service";
import { sweepRetention } from "./retentionJob";

const PDF = Buffer.from("%PDF-1.7\nretention test\n");

beforeEach(async () => {
  delete process.env.DATABASE_URL;
  process.env.DOCUMENT_ENCRYPTION_KEY = Buffer.alloc(32, 3).toString("base64");
  process.env.DOCUMENT_STORAGE_DIR = await mkdtemp(join(tmpdir(), "shedrive-retention-"));
  resetRepo();
  resetBlobStore();
});

async function makeDoc(uploadedAt: string, legalHold = false) {
  const seed = buildSeed();
  const seller = seed.users.find((u) => u.id === "usr_thandi")!;
  const result = await uploadDocument({
    actor: seller,
    ownerType: "USER",
    ownerId: seller.id,
    type: "ID",
    filename: "id.pdf",
    mimeType: "application/pdf",
    bytes: PDF,
    legalHold,
  });
  const repo = await getRepo();
  await repo.update("documents", result.record.id, { uploadedAt });
  return result.record;
}

const yearsAgo = (n: number) =>
  new Date(Date.now() - n * 365 * 86_400_000).toISOString();

test("dry run reports eligible documents without deleting", async () => {
  await makeDoc(yearsAgo(6));
  const result = await sweepRetention(new Date(), true);
  assert.equal(result.eligible, 1);
  assert.equal(result.deleted, 0);
  assert.equal(result.dryRun, true);

  const db = await (await getRepo()).loadAll();
  assert.equal(db.documents[0]?.deletedAt, undefined);
});

test("sweep deletes expired documents and their blobs", async () => {
  const record = await makeDoc(yearsAgo(6));
  const result = await sweepRetention();
  assert.equal(result.deleted, 1);
  assert.equal(await blobStore().exists(record.storageKey), false);

  const db = await (await getRepo()).loadAll();
  assert.ok(db.documents.find((d) => d.id === record.id)?.deletedAt);
});

test("fresh documents and legal holds are skipped", async () => {
  await makeDoc(new Date().toISOString());
  await makeDoc(yearsAgo(6), true);

  const result = await sweepRetention();
  assert.equal(result.eligible, 0);
  assert.equal(result.deleted, 0);
  assert.equal(result.skipped, result.scanned);
});
