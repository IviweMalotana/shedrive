import { buildAuditEvent, type AuditInput } from "@/server/audit";
import type { AuditEvent } from "@/domain/types";
import type { Repo } from "./types";

/**
 * Append an audit entry using the repo's current chain head. Not transactional
 * with the business write yet; see docs/persistence.md for the hardening note.
 */
export async function recordAudit(
  repo: Repo,
  input: AuditInput,
  now: string,
): Promise<AuditEvent> {
  const prevHash = await repo.lastAuditHash();
  const event = buildAuditEvent(prevHash, input, now);
  await repo.appendAudit(event);
  return event;
}
