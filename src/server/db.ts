import type {
  AuditEvent,
  BankAccount,
  Deal,
  Dispute,
  DocumentRecord,
  Listing,
  Offer,
  RiskAssessment,
  User,
  Vehicle,
} from "@/domain/types";
import type { EscrowMatter, FinanceApplication } from "@/domain/integrations";
import { buildSeed } from "./seed";

export interface Db {
  users: User[];
  bankAccounts: BankAccount[];
  vehicles: Vehicle[];
  listings: Listing[];
  offers: Offer[];
  deals: Deal[];
  disputes: Dispute[];
  documents: DocumentRecord[];
  riskAssessments: RiskAssessment[];
  audit: AuditEvent[];
  escrowMatters: EscrowMatter[];
  financeApplications: FinanceApplication[];
}

const globalForDb = globalThis as unknown as { __shedriveDb?: Db };

/**
 * Skeleton store. Replace with Postgres + Prisma/Drizzle before production.
 * The seed is deliberately in-memory so the app runs with zero infrastructure.
 */
export function getDb(): Db {
  if (!globalForDb.__shedriveDb) {
    globalForDb.__shedriveDb = buildSeed();
  }
  return globalForDb.__shedriveDb;
}

export function resetDb(): Db {
  globalForDb.__shedriveDb = buildSeed();
  return globalForDb.__shedriveDb;
}
