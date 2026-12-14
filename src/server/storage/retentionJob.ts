import { getRepo } from "@/server/repo";
import { recordAudit } from "@/server/repo/audit";
import { blobStore } from "./service";
import { isDeletable } from "./retention";

export interface SweepResult {
  scanned: number;
  eligible: number;
  deleted: number;
  skipped: number;
  errors: string[];
  dryRun: boolean;
}

/**
 * Deletes documents whose retention period has expired and which are not under
 * legal hold. Safe to run daily. Use dryRun first.
 */
export async function sweepRetention(
  now = new Date(),
  dryRun = false,
): Promise<SweepResult> {
  const repo = await getRepo();
  const db = await repo.loadAll();
  const result: SweepResult = {
    scanned: 0,
    eligible: 0,
    deleted: 0,
    skipped: 0,
    errors: [],
    dryRun,
  };

  for (const record of db.documents) {
    if (record.deletedAt) continue;
    result.scanned++;

    if (!isDeletable(record, now)) {
      result.skipped++;
      continue;
    }
    result.eligible++;

    if (dryRun) continue;

    try {
      if (record.storageKey) await blobStore().delete(record.storageKey);
      const deletedAt = now.toISOString();
      await repo.transaction(async (tx) => {
        await tx.update("documents", record.id, { deletedAt });
        await recordAudit(
          tx,
          {
            actorId: "SYSTEM",
            actorRole: "SYSTEM",
            action: "DOCUMENT_RETENTION_DELETED",
            entityType: "DOCUMENT",
            entityId: record.id,
            metadata: {
              retentionClass: record.retentionClass,
              uploadedAt: record.uploadedAt,
            },
          },
          deletedAt,
        );
      });
      result.deleted++;
    } catch (error) {
      result.errors.push(
        `${record.id}: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    }
  }

  return result;
}
