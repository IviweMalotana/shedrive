import type { AuditEvent } from "@/domain/types";
import type { Db, EntityKind, Repo } from "./types";
import { ENTITY_KINDS, emptyDb, idOf } from "./types";
import { SCHEMA_SQL } from "./schema";

export interface SqlClient {
  query<T = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<{ rows: T[] }>;
  /** Multi-statement execution. Required for migrations on drivers that use the extended protocol. */
  exec?(text: string): Promise<unknown>;
  /** Run work on a single connection inside BEGIN/COMMIT. */
  transaction?<T>(fn: (tx: SqlClient) => Promise<T>): Promise<T>;
}

/**
 * Postgres entity store: one row per aggregate, JSONB payload.
 *
 * Phase 1 choice. The normalised target is prisma/schema.prisma. This keeps the
 * migration small and lets the domain stay pure; normalise table-by-table as
 * query patterns demand.
 */
export class PostgresRepo implements Repo {
  constructor(
    private sql: SqlClient,
    private inTransaction = false,
  ) {}

  async init(): Promise<void> {
    if (this.sql.exec) await this.sql.exec(SCHEMA_SQL);
    else await this.sql.query(SCHEMA_SQL);
  }

  async transaction<T>(fn: (tx: Repo) => Promise<T>): Promise<T> {
    if (this.inTransaction || !this.sql.transaction) return fn(this);
    return this.sql.transaction(async (txSql) => fn(new PostgresRepo(txSql, true)));
  }

  async lockAuditChain(): Promise<void> {
    // Transaction-scoped advisory lock: serialises the read-last-hash + append
    // sequence so two concurrent writers cannot fork the chain.
    if (!this.inTransaction) return;
    await this.sql.query("SELECT pg_advisory_xact_lock(727274)");
  }

  async loadAll(): Promise<Db> {
    const db = emptyDb();
    for (const kind of ENTITY_KINDS) {
      const { rows } = await this.sql.query<{ data: unknown }>(
        "SELECT data FROM entities WHERE kind = $1 ORDER BY created_at ASC",
        [kind],
      );
      const target = db[kind] as unknown as unknown[];
      for (const row of rows) target.push(row.data);
    }
    db.audit = await this.listAudit();
    return db;
  }

  async insert(kind: EntityKind, row: unknown): Promise<void> {
    const id = idOf(kind, row);
    await this.sql.query(
      `INSERT INTO entities (kind, id, data, updated_at)
       VALUES ($1, $2, $3::jsonb, now())
       ON CONFLICT (kind, id)
       DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
      [kind, id, JSON.stringify(row)],
    );
  }

  async update(kind: EntityKind, id: string, patch: Record<string, unknown>): Promise<void> {
    const { rows } = await this.sql.query<{ id: string }>(
      `UPDATE entities
          SET data = data || $3::jsonb, updated_at = now()
        WHERE kind = $1 AND id = $2
        RETURNING id`,
      [kind, id, JSON.stringify(patch)],
    );
    if (rows.length === 0) throw new Error(`No ${kind} row with id ${id}`);
  }

  async lastAuditHash(): Promise<string> {
    const { rows } = await this.sql.query<{ hash: string | null }>(
      "SELECT data->>'payloadHash' AS hash FROM audit_events ORDER BY seq DESC LIMIT 1",
    );
    return rows[0]?.hash ?? "GENESIS";
  }

  async listAudit(): Promise<AuditEvent[]> {
    const { rows } = await this.sql.query<{ data: AuditEvent }>(
      "SELECT data FROM audit_events ORDER BY seq ASC",
    );
    return rows.map((r) => r.data);
  }

  async appendAudit(event: AuditEvent): Promise<void> {
    await this.sql.query(
      "INSERT INTO audit_events (id, at, data) VALUES ($1, $2::timestamptz, $3::jsonb)",
      [event.id, event.at, JSON.stringify(event)],
    );
  }
}
