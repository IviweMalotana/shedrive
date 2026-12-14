import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { PostgresRepo, type SqlClient } from "./postgres";
import { ENTITY_KINDS } from "./types";
import { buildSeed } from "@/server/seed";
import { verifyAuditChain } from "@/server/audit";
import { recordAudit } from "./audit";

async function freshRepo() {
  const pg = new PGlite();
  // PGlite is single-connection. Serialise transactions so the test harness
  // behaves like a pool rather than interleaving BEGIN on one connection.
  let lock: Promise<unknown> = Promise.resolve();
  const sql: SqlClient = {
    query: async <T>(text: string, params?: unknown[]) => {
      const result = await pg.query(text, params as never[] | undefined);
      return { rows: result.rows as T[] };
    },
    exec: async (text: string) => {
      await pg.exec(text);
    },
    transaction: <T>(fn: (tx: SqlClient) => Promise<T>): Promise<T> => {
      const next = lock.then(async () => {
        await pg.exec("BEGIN");
        try {
          const result = await fn(sql);
          await pg.exec("COMMIT");
          return result;
        } catch (error) {
          await pg.exec("ROLLBACK");
          throw error;
        }
      });
      lock = next.catch(() => undefined);
      return next;
    },
  };
  const repo = new PostgresRepo(sql);
  await repo.init();
  return { pg, sql, repo };
}

test("postgres repo round-trips every entity kind", async () => {
  const { pg, repo } = await freshRepo();
  const seed = buildSeed();

  for (const kind of ENTITY_KINDS) {
    for (const row of seed[kind]) {
      await repo.insert(kind, row);
    }
  }
  for (const event of seed.audit) {
    await repo.appendAudit(event);
  }

  const loaded = await repo.loadAll();
  for (const kind of ENTITY_KINDS) {
    assert.equal(
      loaded[kind].length,
      seed[kind].length,
      `${kind} count mismatch`,
    );
  }
  assert.equal(loaded.users.length, 5);
  assert.equal(loaded.vehicles.length, 6);
  assert.equal(loaded.listings.length, 6);
  assert.equal(loaded.deals.length, 1);
  assert.ok(verifyAuditChain(loaded.audit), "audit chain must verify after a round trip");

  await pg.close();
});

test("insert is an upsert and update merges shallowly", async () => {
  const { pg, repo } = await freshRepo();
  const seed = buildSeed();
  const deal = seed.deals[0]!;
  await repo.insert("deals", deal);

  const updated = { ...deal, state: "FUNDS_RELEASED" as const };
  await repo.insert("deals", updated);
  let loaded = await repo.loadAll();
  assert.equal(loaded.deals.length, 1);
  assert.equal(loaded.deals[0]?.state, "FUNDS_RELEASED");

  await repo.update("deals", deal.id, { transferRef: "NATIS-TEST" });
  loaded = await repo.loadAll();
  assert.equal(loaded.deals[0]?.transferRef, "NATIS-TEST");
  assert.equal(loaded.deals[0]?.state, "FUNDS_RELEASED", "shallow merge keeps other fields");

  await pg.close();
});

test("unknown entity updates fail loudly", async () => {
  const { pg, repo } = await freshRepo();
  await assert.rejects(() => repo.update("users", "nope", { displayName: "x" }));
  await pg.close();
});

test("audit table rejects updates and deletes", async () => {
  const { pg, repo, sql } = await freshRepo();
  const seed = buildSeed();
  for (const event of seed.audit) await repo.appendAudit(event);

  await assert.rejects(() => sql.query("UPDATE audit_events SET data = '{}'::jsonb"));
  await assert.rejects(() => sql.query("DELETE FROM audit_events"));
  const audit = await repo.listAudit();
  assert.equal(audit.length, seed.audit.length);
  await pg.close();
});

test("lastAuditHash follows the chain", async () => {
  const { pg, repo } = await freshRepo();
  assert.equal(await repo.lastAuditHash(), "GENESIS");
  const seed = buildSeed();
  for (const event of seed.audit) await repo.appendAudit(event);
  const last = seed.audit[seed.audit.length - 1]!;
  assert.equal(await repo.lastAuditHash(), last.payloadHash);
  await pg.close();
});

test("transactions commit together and roll back together", async () => {
  const { pg, repo } = await freshRepo();
  const seed = buildSeed();

  await repo.transaction(async (tx) => {
    await tx.insert("users", seed.users[0]!);
    await tx.insert("vehicles", seed.vehicles[0]!);
  });

  let loaded = await repo.loadAll();
  assert.equal(loaded.users.length, 1);
  assert.equal(loaded.vehicles.length, 1);

  await assert.rejects(
    () =>
      repo.transaction(async (tx) => {
        await tx.insert("users", seed.users[1]!);
        await tx.insert("listings", seed.listings[0]!);
        throw new Error("simulated failure");
      }),
    /simulated failure/,
  );

  loaded = await repo.loadAll();
  assert.equal(loaded.users.length, 1, "failed transaction must not leave a user");
  assert.equal(loaded.listings.length, 0, "failed transaction must not leave a listing");

  await pg.close();
});

test("audit entries written through recordAudit stay chained", async () => {
  const { pg, repo } = await freshRepo();
  const now = "2026-12-13T10:00:00.000Z";

  await recordAudit(
    repo,
    { actorId: "a", actorRole: "ADMIN", action: "ONE", entityType: "DEAL", entityId: "d1" },
    now,
  );
  await recordAudit(
    repo,
    { actorId: "b", actorRole: "ADMIN", action: "TWO", entityType: "DEAL", entityId: "d1" },
    "2026-12-13T10:01:00.000Z",
  );

  const loaded = await repo.loadAll();
  assert.equal(loaded.audit.length, 2);
  assert.ok(verifyAuditChain(loaded.audit));
  assert.equal(loaded.audit[1]?.prevHash, loaded.audit[0]?.payloadHash);
  await pg.close();
});

test("concurrent audit appends do not fork the chain", async () => {
  const { pg, repo } = await freshRepo();
  const now = "2026-12-13T10:00:00.000Z";

  await Promise.all(
    Array.from({ length: 8 }, (_, i) =>
      recordAudit(
        repo,
        {
          actorId: `u${i}`,
          actorRole: "ADMIN",
          action: `PARALLEL_${i}`,
          entityType: "DEAL",
          entityId: "d1",
        },
        now,
      ),
    ),
  );

  const loaded = await repo.loadAll();
  assert.equal(loaded.audit.length, 8);
  assert.ok(verifyAuditChain(loaded.audit), "parallel appends must still form one chain");
  await pg.close();
});
