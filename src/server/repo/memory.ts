import type { AuditEvent } from "@/domain/types";
import type { Db, EntityKind, Repo } from "./types";
import { idOf } from "./types";

/**
 * In-memory implementation used for local demos and unit tests.
 * Same contract as PostgresRepo, so the app code does not care.
 */
export class MemoryRepo implements Repo {
  private inTransaction = false;

  constructor(private db: Db) {}

  async init(): Promise<void> {
    // Nothing to do.
  }

  async transaction<T>(fn: (tx: Repo) => Promise<T>): Promise<T> {
    if (this.inTransaction) return fn(this);
    const snapshot = structuredClone(this.db);
    this.inTransaction = true;
    try {
      return await fn(this);
    } catch (error) {
      Object.assign(this.db, snapshot);
      throw error;
    } finally {
      this.inTransaction = false;
    }
  }

  async lockAuditChain(): Promise<void> {
    // Single-threaded in-process store; the transaction guard is enough.
  }

  async loadAll(): Promise<Db> {
    return this.db;
  }

  async insert(kind: EntityKind, row: unknown): Promise<void> {
    const id = idOf(kind, row);
    const rows = this.db[kind] as unknown as Array<Record<string, unknown>>;
    const index = rows.findIndex((r) => idOf(kind, r) === id);
    if (index >= 0) rows[index] = row as Record<string, unknown>;
    else rows.push(row as Record<string, unknown>);
  }

  async update(kind: EntityKind, id: string, patch: Record<string, unknown>): Promise<void> {
    const rows = this.db[kind] as unknown as Array<Record<string, unknown>>;
    const index = rows.findIndex((r) => idOf(kind, r) === id);
    if (index < 0) throw new Error(`No ${kind} row with id ${id}`);
    rows[index] = { ...rows[index], ...patch };
  }

  async lastAuditHash(): Promise<string> {
    return this.db.audit[this.db.audit.length - 1]?.payloadHash ?? "GENESIS";
  }

  async listAudit(): Promise<AuditEvent[]> {
    return this.db.audit;
  }

  async appendAudit(event: AuditEvent): Promise<void> {
    this.db.audit.push(event);
  }
}
