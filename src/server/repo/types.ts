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
import type {
  OtpChallenge,
  PasskeyCredential,
  Session,
  WebauthnChallenge,
} from "@/domain/auth";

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
  sessions: Session[];
  otpChallenges: OtpChallenge[];
  passkeyCredentials: PasskeyCredential[];
  webauthnChallenges: WebauthnChallenge[];
}

/** Collections stored as entity rows. Audit is stored separately. */
export const ENTITY_KINDS = [
  "users",
  "bankAccounts",
  "vehicles",
  "listings",
  "offers",
  "deals",
  "disputes",
  "documents",
  "riskAssessments",
  "escrowMatters",
  "financeApplications",
  "sessions",
  "otpChallenges",
  "passkeyCredentials",
  "webauthnChallenges",
] as const;

export type EntityKind = (typeof ENTITY_KINDS)[number];

export function emptyDb(): Db {
  return {
    users: [],
    bankAccounts: [],
    vehicles: [],
    listings: [],
    offers: [],
    deals: [],
    disputes: [],
    documents: [],
    riskAssessments: [],
    audit: [],
    escrowMatters: [],
    financeApplications: [],
    sessions: [],
    otpChallenges: [],
    passkeyCredentials: [],
    webauthnChallenges: [],
  };
}

/**
 * Entities whose primary key is not `id`.
 */
export function idOf(kind: EntityKind, row: unknown): string {
  if (kind === "escrowMatters") return (row as EscrowMatter).matterId;
  if (kind === "financeApplications") return (row as FinanceApplication).applicationId;
  return (row as { id: string }).id;
}

export interface Repo {
  /** Create tables if needed. Idempotent. */
  init(): Promise<void>;
  /** Load every collection plus the audit log. */
  loadAll(): Promise<Db>;
  /** Insert or replace one entity. */
  insert(kind: EntityKind, row: unknown): Promise<void>;
  /** Shallow merge a patch into one entity. */
  update(kind: EntityKind, id: string, patch: Record<string, unknown>): Promise<void>;
  /**
   * Run a set of writes atomically. Nested calls join the outer transaction.
   */
  transaction<T>(fn: (tx: Repo) => Promise<T>): Promise<T>;
  /** Serialise audit-chain appends. Must be called inside a transaction. */
  lockAuditChain(): Promise<void>;
  lastAuditHash(): Promise<string>;
  listAudit(): Promise<AuditEvent[]>;
  appendAudit(event: AuditEvent): Promise<void>;
}
