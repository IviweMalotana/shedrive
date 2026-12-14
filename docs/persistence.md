# Persistence

The app can run on two backends behind one interface:

| `DATABASE_URL` | Backend | Use |
| --- | --- | --- |
| empty | `MemoryRepo` with the seed | Local demo, tests, zero setup |
| set | `PostgresRepo` over `pg` | Staging and production |

Both implement `Repo` in `src/server/repo/types.ts`. Services never branch on the backend.

---

## Why an entity store first

Phase 1 stores each aggregate as a row in `entities (kind, id, data jsonb)`. The normalised
target is in `prisma/schema.prisma`.

This is a deliberate staging decision:

- It keeps the migration small and the domain pure.
- It gives real persistence, real SQL, real backups and real connection pooling immediately.
- It avoids a 16-table rewrite before the product has proven its query patterns.

It is **not** the final shape. Normalise table by table as reporting, search or scale demands it.
The repository boundary means that work does not touch the UI or the domain.

Trade-offs to accept consciously:

- No foreign keys or column-level constraints yet. Validation lives in the domain and adapters.
- Cross-entity queries load the collections involved. Fine at hundreds of rows, not millions.
- `update` is a shallow JSONB merge. Nested fields must be replaced as whole values (the deal
  `history` array is replaced, which is correct).

---

## Schema

```sql
entities (
  kind       text,        -- "users", "listings", "deals", ...
  id         text,        -- id, matterId, or applicationId
  data       jsonb,
  created_at timestamptz,
  updated_at timestamptz,
  primary key (kind, id)
)

audit_events (
  seq  bigserial primary key,
  id   text unique,
  at   timestamptz,
  data jsonb
)
```

A database trigger rejects `UPDATE` and `DELETE` on `audit_events`, so audit history is append-only
at the storage layer, not just in application code.

Files:

- `db/migrations/001_entities.sql` — the migration to run with `psql` or your migration tool.
- `src/server/repo/schema.ts` — the same DDL embedded for runtime initialisation.
- `src/server/repo/postgres.ts` — the repository.
- `src/server/repo/memory.ts` — the demo repository.
- `src/server/repo/postgres.test.ts` — round-trip tests against PGlite.

---

## Run against Postgres

```bash
export DATABASE_URL=postgresql://user:pass@host:5432/shedrive
npm run db:migrate
npm run dev
```

`db:migrate` is idempotent (`CREATE TABLE IF NOT EXISTS`). For production, use a proper migration
runner (Prisma Migrate, Flyway, Atlas, or your platform's) so versions are tracked.

The app calls `repo.init()` on first use, which also applies the DDL if the tables are missing.
That is convenient for staging and unacceptable for production — disable it there and run migrations
in the deploy pipeline.

---

## Verification

`src/server/repo/postgres.test.ts` runs the real repository against **PGlite**, an embedded
Postgres compiled to WASM, because the development machine has no Postgres or Docker. It proves:

- every entity kind round-trips;
- insert is an upsert and update merges shallowly;
- unknown updates fail loudly;
- the audit chain still verifies after a round trip;
- the audit table rejects `UPDATE` and `DELETE`;
- transactions commit together and roll back together;
- audit entries written through `recordAudit` stay chained;
- concurrent audit appends do not fork the chain.

Run:

```bash
npm test
```

This is not a substitute for a staging database test. Before go-live, run the same migration and a
smoke test against the managed Postgres you will actually use (Neon, Supabase, RDS, Cloud SQL, or a
South African host if data residency requires it).

---

## Production hardening still needed

1. **Transactions are implemented.** `Repo.transaction()` wraps the business write and its audit
   entry; `recordAudit` takes a transaction-scoped advisory lock so the read-head + append sequence
   cannot fork the chain. Nested calls join the outer transaction. See
   `src/server/repo/postgres.ts` and `src/server/repo/audit.ts`.
2. **Lock scope.** The audit advisory lock is global. That is correct but will serialise all audit
   writes under load. If throughput matters, scope it per entity (`hashtext(entityId)`) at the cost
   of a weaker global order.
3. **Deadlocks.** Any future multi-row transaction must take locks in a consistent order. Today the
   only lock is the audit advisory lock.
4. **Connection pooling.** `PgSql` uses a pool of 10. Size it to the platform, and use a pooler
   (PgBouncer/Prisma Accelerate) for serverless.
5. **Migrations in CI.** Version them; never rely on `init()` in production.
6. **Backups and PITR.** Daily backups plus point-in-time recovery. Test a restore.
7. **Encryption.** TLS in transit; disk encryption at rest; consider column encryption for
   verification references.
8. **Row-level security.** If you add direct database access for analytics, use RLS and a
   read-only role.
9. **Data residency.** POPIA s72 applies if you store personal information outside South Africa.
   Choose the region deliberately and document the transfer assessment.
10. **Retention.** FICA records: five years. Disputes: litigation hold. Implement a retention job.
11. **PII in logs.** Do not log ID numbers, bank details or document contents. The notification
    adapter already masks recipients.

---

## Normalisation path

When you outgrow the entity store, normalise in this order (highest query value first):

1. `listings`, `vehicles`, `users` — browse, search, filters.
2. `deals`, `deal_events` — operational dashboards and reporting.
3. `risk_assessments`, `fraud_signals` — rule tuning and regulator exports.
4. `documents`, `audit_events` — retention and legal discovery.

`prisma/schema.prisma` is the target. Keep the `Repo` interface; swap the implementation and the
rest of the app is untouched.
