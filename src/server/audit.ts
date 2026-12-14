import { createHash } from "node:crypto";
import type { AuditEvent } from "@/domain/types";

export function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

/** Stable JSON: keys sorted, so the hash does not depend on insertion order. */
export function canonical(payload: unknown): string {
  const seen = new WeakSet<object>();
  const walk = (value: unknown): unknown => {
    if (value === null || typeof value !== "object") return value;
    if (seen.has(value as object)) return "[circular]";
    seen.add(value as object);
    if (Array.isArray(value)) return value.map(walk);
    return Object.fromEntries(
      Object.keys(value as Record<string, unknown>)
        .sort()
        .map((key) => [key, walk((value as Record<string, unknown>)[key])]),
    );
  };
  return JSON.stringify(walk(payload));
}

export interface AuditInput {
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}

function hashEvent(e: Omit<AuditEvent, "id" | "payloadHash">): string {
  return sha256(
    canonical({
      at: e.at,
      actorId: e.actorId,
      actorRole: e.actorRole,
      action: e.action,
      entityType: e.entityType,
      entityId: e.entityId,
      prevHash: e.prevHash,
      metadata: e.metadata ?? null,
    }),
  );
}

export function buildAuditEvent(prevHash: string, input: AuditInput, now: string): AuditEvent {
  const base = {
    at: now,
    actorId: input.actorId,
    actorRole: input.actorRole,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    prevHash,
    metadata: input.metadata,
  };
  return {
    id: `aud_${sha256(`${now}:${input.entityId}:${prevHash}`).slice(0, 16)}`,
    ...base,
    payloadHash: hashEvent(base),
  };
}

/**
 * Append-only, hash-chained audit entry. Each entry commits to the previous
 * hash, so deleting or editing history breaks the chain and is detectable.
 */
export function appendAudit(log: AuditEvent[], input: AuditInput, now: string): AuditEvent {
  const event = buildAuditEvent(log[log.length - 1]?.payloadHash ?? "GENESIS", input, now);
  log.push(event);
  return event;
}

export function verifyAuditChain(log: AuditEvent[]): boolean {
  let prevHash = "GENESIS";
  for (const event of log) {
    if (event.prevHash !== prevHash) return false;
    const { id: _id, payloadHash, ...rest } = event;
    if (hashEvent(rest) !== payloadHash) return false;
    prevHash = payloadHash;
  }
  return true;
}
