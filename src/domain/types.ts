// ---------------------------------------------------------------------------
// SheDrive domain types
//
// Pure TypeScript. No framework, no database, no network. Everything in
// `src/domain` is deterministic and unit-testable. Adapters live in
// `src/server/adapters`.
// ---------------------------------------------------------------------------

export type Cents = number;
export type Iso = string;

export type UserRole = "SELLER" | "BUYER" | "BOTH" | "ADMIN" | "ATTORNEY";
export type UserStatus = "ACTIVE" | "SUSPENDED" | "CLOSED";

/** 0 = registered, 4 = escrow-ready. See domain/trust.ts */
export type TrustTier = 0 | 1 | 2 | 3 | 4;

export interface User {
  id: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  trustTier: TrustTier;
  /** Set only after a liveness + ID match. We never store the raw ID number. */
  identityVerifiedAt?: Iso;
  genderVerifiedAt?: Iso;
  popiaConsentAt?: Iso;
  sanctionsClearAt?: Iso;
  createdAt: Iso;
}

export interface BankAccount {
  id: string;
  userId: string;
  bankName: string;
  accountLast4: string;
  /** Name on the bank account must match the verified identity. */
  accountHolderName: string;
  verificationStatus: "UNVERIFIED" | "PENDING" | "VERIFIED" | "FAILED";
  verifiedAt?: Iso;
}

// ---------------------------------------------------------------------------
// Vehicle
// ---------------------------------------------------------------------------

export type FinanceStatus = "CLEAR" | "FINANCED" | "UNKNOWN";

export interface VehicleHistory {
  provider: string;
  checkedAt: Iso;
  vinMatch: boolean;
  engineNumberMatch: boolean;
  stolen: boolean;
  writeOff: boolean;
  /** An active finance agreement or lien registered against the vehicle. */
  encumbrance: boolean;
  odometerRollback: boolean;
  /** Number of prior owners known to the data provider. */
  previousOwners: number;
  notes: string[];
}

export interface Inspection {
  id: string;
  vehicleId: string;
  type: "DESK" | "PHYSICAL";
  inspector: string;
  score: number; // 0-100
  roadworthy: boolean;
  findings: string[];
  completedAt: Iso;
}

export interface Vehicle {
  id: string;
  vin: string;
  engineNumber: string;
  make: string;
  model: string;
  variant?: string;
  year: number;
  mileageKm: number;
  registrationNumber: string;
  province: string;
  /** Name on the NaTIS registration certificate (RC1). */
  registeredOwnerName: string;
  financeStatus: FinanceStatus;
  /** True only when a settlement letter was verified directly with the bank. */
  settlementLetterVerified?: boolean;
  history: VehicleHistory;
  inspection?: Inspection;
  photos: string[];
  /** Indicative retail value from the vehicle-data provider, in cents. */
  marketValueCents?: Cents;
}

// ---------------------------------------------------------------------------
// Listing & offers
// ---------------------------------------------------------------------------

export type ListingStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "LIVE"
  | "RESERVED"
  | "SOLD"
  | "WITHDRAWN"
  | "BLOCKED";

export interface Listing {
  id: string;
  vehicleId: string;
  sellerId: string;
  askPriceCents: Cents;
  description: string;
  status: ListingStatus;
  riskAssessmentId?: string;
  createdAt: Iso;
  publishedAt?: Iso;
}

export type OfferStatus =
  | "SUBMITTED"
  | "ACCEPTED"
  | "DECLINED"
  | "WITHDRAWN"
  | "EXPIRED";

export interface Offer {
  id: string;
  listingId: string;
  buyerId: string;
  amountCents: Cents;
  status: OfferStatus;
  createdAt: Iso;
}

// ---------------------------------------------------------------------------
// Deal / escrow
// ---------------------------------------------------------------------------

export type PaymentRoute = "BANK_FINANCE" | "ATTORNEY_TRUST";

export type DealState =
  | "OFFER_ACCEPTED"
  | "BUYER_VERIFIED"
  | "FINANCE_APPLIED"
  | "FINANCE_APPROVED"
  | "SALE_AGREEMENT_SIGNED"
  | "INSPECTION_PASSED"
  | "FUNDS_SECURED"
  | "TRANSFER_LODGED"
  | "HANDOVER_CONFIRMED"
  | "FUNDS_RELEASED"
  | "COMPLETED"
  | "DISPUTED"
  | "REFUNDED"
  | "CANCELLED";

export interface DealEvent {
  at: Iso;
  from: DealState | null;
  to: DealState;
  actorId: string;
  actorRole: UserRole | "SYSTEM" | "ATTORNEY";
  note?: string;
}

export interface Deal {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  agreedPriceCents: Cents;
  paymentRoute: PaymentRoute;
  state: DealState;
  /** Attorney firm handling the escrow matter, if route is ATTORNEY_TRUST. */
  escrowMatterId?: string;
  escrowStatus?: EscrowStatus;
  financePartnerId?: string;
  financeApplicationId?: string;
  financeApprovedCents?: Cents;
  agreementDocumentId?: string;
  inspectionId?: string;
  transferRef?: string;
  handoverAt?: Iso;
  fundsSecuredAt?: Iso;
  releasedAt?: Iso;
  createdAt: Iso;
  history: DealEvent[];
}

export type EscrowStatus =
  | "NOT_STARTED"
  | "MATTER_OPENED"
  | "AWAITING_FUNDS"
  | "FUNDS_IN_TRUST"
  | "RELEASE_INSTRUCTED"
  | "RELEASED"
  | "REFUNDED"
  | "ON_HOLD";

export type DisputeStatus = "OPEN" | "UNDER_REVIEW" | "RESOLVED" | "ESCALATED";

export interface Dispute {
  id: string;
  dealId: string;
  openedBy: string;
  reason: string;
  status: DisputeStatus;
  createdAt: Iso;
  resolvedAt?: Iso;
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

export type DocumentType =
  | "ID"
  | "PROOF_OF_ADDRESS"
  | "BANK_CONFIRMATION"
  | "RC1"
  | "ROADWORTHY"
  | "FINANCE_SETTLEMENT"
  | "SALE_AGREEMENT"
  | "INSPECTION_REPORT"
  | "PROOF_OF_PAYMENT";

export type DocumentStatus = "UPLOADED" | "PENDING_REVIEW" | "VERIFIED" | "REJECTED";

export type ScanStatus = "PENDING" | "CLEAN" | "INFECTED" | "FAILED";
export type RetentionClass = "FICA" | "KYC" | "DEAL" | "DISPUTE";

export const DOCUMENT_TYPES = [
  "ID",
  "PROOF_OF_ADDRESS",
  "BANK_CONFIRMATION",
  "RC1",
  "ROADWORTHY",
  "FINANCE_SETTLEMENT",
  "SALE_AGREEMENT",
  "INSPECTION_REPORT",
  "PROOF_OF_PAYMENT",
] as const;

export interface DocumentEncryption {
  alg: "AES-256-GCM";
  /** Short fingerprint of the key-encryption key, for rotation. */
  keyId: string;
  iv: string;
  tag: string;
  /** Data key, wrapped with the KEK. */
  wrappedKey: string;
}

export interface DocumentRecord {
  id: string;
  ownerType: "USER" | "VEHICLE" | "DEAL";
  ownerId: string;
  type: DocumentType;
  storageKey: string;
  sha256: string;
  status: DocumentStatus;
  uploadedAt: Iso;
  reviewedAt?: Iso;
  reviewedBy?: string;
  mimeType?: string;
  sizeBytes?: number;
  /** Hash of the plaintext, for integrity checks before decryption. */
  contentSha256?: string;
  scanStatus?: ScanStatus;
  retentionClass?: RetentionClass;
  legalHold?: boolean;
  deletedAt?: Iso;
  encryption?: DocumentEncryption;
}

// ---------------------------------------------------------------------------
// Risk / fraud
// ---------------------------------------------------------------------------

export type Severity = "INFO" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type FraudCategory =
  | "IDENTITY"
  | "VEHICLE"
  | "BEHAVIOUR"
  | "PAYMENT"
  | "TRANSACTION"
  | "SANCTIONS";

export interface FraudSignal {
  ruleId: string;
  category: FraudCategory;
  severity: Severity;
  weight: number;
  title: string;
  detail: string;
  /** A hard block cannot be overridden by score alone. Human appeal only. */
  hardBlock: boolean;
  evidence?: Record<string, unknown>;
}

export type RiskSubjectType = "USER" | "VEHICLE" | "LISTING" | "DEAL";

export type RiskBand = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type RiskDecision = "ALLOW" | "REVIEW" | "BLOCK";

export interface RiskAssessment {
  id: string;
  subjectType: RiskSubjectType;
  subjectId: string;
  score: number;
  band: RiskBand;
  decision: RiskDecision;
  signals: FraudSignal[];
  reasons: string[];
  assessedAt: Iso;
  /** "SYSTEM" or the admin user id who overrode the decision. */
  decidedBy: string;
  reviewNote?: string;
}

export interface RiskAssessmentInput {
  id?: string;
  subjectType: RiskSubjectType;
  subjectId: string;
  signals: FraudSignal[];
  now?: Iso;
  decidedBy?: string;
}

// ---------------------------------------------------------------------------
// Audit
// ---------------------------------------------------------------------------

export interface AuditEvent {
  id: string;
  at: Iso;
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  /** Hash of the canonical payload. Tamper-evident chain, not a blockchain. */
  payloadHash: string;
  /** Hash of the previous entry. "GENESIS" for the first entry. */
  prevHash: string;
  metadata?: Record<string, unknown>;
}
