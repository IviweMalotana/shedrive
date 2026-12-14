import { buildAuditEvent, type AuditInput } from "@/server/audit";
import type { AuditEvent } from "@/domain/types";
import type { Repo } from "./types";

/**
 * Append an audit entry atomically with the caller's business write.
 *
 * The advisory lock (inside the transaction) serialises the read-head + append
 * sequence, so concurrent writers cannot fork the hash chain. Call this with the
 * transaction repo, not the base repo, when the business write is in a transaction.
 */
export async function recordAudit(
  repo: Repo,
  input: AuditInput,
  now: string,
): Promise<AuditEvent> {
  return repo.transaction(async (tx) => {
    await tx.lockAuditChain();
    const prevHash = await tx.lastAuditHash();
    const event = buildAuditEvent(prevHash, input, now);
    await tx.appendAudit(event);
    return event;
  });
}
