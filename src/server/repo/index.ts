import type { Repo } from "./types";
import { MemoryRepo } from "./memory";
import { PostgresRepo } from "./postgres";
import { PgSql } from "./pgSql";
import { buildSeed } from "@/server/seed";

const globalForRepo = globalThis as unknown as { __shedriveRepo?: Promise<Repo> };

/**
 * Choose a backend:
 *   DATABASE_URL set -> Postgres
 *   otherwise        -> in-memory seed (zero setup demo)
 *
 * The interface is identical, so services never branch on the backend.
 */
export function getRepo(): Promise<Repo> {
  if (!globalForRepo.__shedriveRepo) {
    globalForRepo.__shedriveRepo = createRepo();
  }
  return globalForRepo.__shedriveRepo;
}

async function createRepo(): Promise<Repo> {
  const url = process.env.DATABASE_URL;
  const repo: Repo = url
    ? new PostgresRepo(new PgSql(url))
    : new MemoryRepo(buildSeed());
  await repo.init();
  return repo;
}

/** Test helper. */
export function resetRepo(): void {
  globalForRepo.__shedriveRepo = undefined;
}
