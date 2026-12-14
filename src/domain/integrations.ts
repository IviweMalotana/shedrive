// ---------------------------------------------------------------------------
// Integration contracts
//
// These are the seams where real providers plug in. Every adapter in
// `src/server/adapters` implements one of these. The app never calls a
// provider SDK directly.
// ---------------------------------------------------------------------------

import type { Cents, Iso } from "./types";

// --- KYC / identity ---------------------------------------------------------

export type KycDecision = "VERIFIED" | "FAILED" | "MANUAL_REVIEW";

export interface KycRequest {
  userId: string;
  /** Raw ID number is sent to the provider and never persisted by us. */
  idNumber: string;
  selfieRef: string;
  consentAt: Iso;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  phoneNumber?: string;
}

export interface KycOutcome {
  decision: KycDecision;
  provider: string;
  reference: string;
  livenessScore: number;
  nameMatch: boolean;
  /** Provider's reading of the ID number's sex field. Never used alone. */
  idSex: "F" | "M" | "UNKNOWN";
  reasons: string[];
  completedAt: Iso;
}

export interface KycProvider {
  readonly name: string;
  verify(request: KycRequest): Promise<KycOutcome>;
}

// --- Vehicle data -----------------------------------------------------------

export interface VehicleLookupRequest {
  vin: string;
  registrationNumber?: string;
}

export interface VehicleLookupResult {
  provider: string;
  reference: string;
  vinMatch: boolean;
  engineNumberMatch: boolean;
  stolen: boolean;
  writeOff: boolean;
  encumbrance: boolean;
  odometerRollback: boolean;
  previousOwners: number;
  marketValueCents: Cents;
  notes: string[];
  checkedAt: Iso;
}

export interface VehicleDataProvider {
  readonly name: string;
  lookup(request: VehicleLookupRequest): Promise<VehicleLookupResult>;
}

// --- Attorney escrow --------------------------------------------------------

export type EscrowMatterStatus =
  | "MATTER_OPENED"
  | "AWAITING_FUNDS"
  | "FUNDS_IN_TRUST"
  | "RELEASE_INSTRUCTED"
  | "RELEASED"
  | "REFUNDED"
  | "ON_HOLD";

export interface EscrowMatter {
  matterId: string;
  dealId: string;
  attorneyFirm: string;
  lpcNumber: string;
  trustAccountRef: string;
  status: EscrowMatterStatus;
  conditions: string[];
  createdAt: Iso;
  fundsReceivedAt?: Iso;
  releasedAt?: Iso;
}

export interface OpenMatterInput {
  dealId: string;
  buyerName: string;
  sellerName: string;
  amountCents: Cents;
}

export interface AttorneyEscrowAdapter {
  readonly name: string;
  openMatter(input: OpenMatterInput): Promise<EscrowMatter>;
  confirmFunds(matterId: string): Promise<EscrowMatter>;
  instructRelease(matterId: string, beneficiaryRef: string): Promise<EscrowMatter>;
  refund(matterId: string): Promise<EscrowMatter>;
  getMatter(matterId: string): Promise<EscrowMatter | null>;
}

// --- Bank finance -----------------------------------------------------------

export type FinanceDecision = "APPROVED" | "DECLINED" | "REFERRED";

export interface FinanceApplication {
  applicationId: string;
  dealId: string;
  partnerId: string;
  buyerId: string;
  amountCents: Cents;
  termMonths: number;
  status: FinanceDecision;
  approvedCents?: Cents;
  monthlyInstalmentCents?: Cents;
  reasons: string[];
  submittedAt: Iso;
  decidedAt?: Iso;
}

export interface FinancePartner {
  readonly id: string;
  readonly name: string;
  submit(dealId: string, buyerId: string, amountCents: Cents): Promise<FinanceApplication>;
  decision(applicationId: string): Promise<FinanceApplication>;
  /** Instruct the bank to settle existing finance and pay the balance. */
  instructPayout(applicationId: string): Promise<FinanceApplication>;
}

// --- Notifications ----------------------------------------------------------

export interface Notification {
  to: string;
  channel: "EMAIL" | "SMS" | "IN_APP";
  template: string;
  data: Record<string, string>;
}

export interface NotificationService {
  send(notification: Notification): Promise<void>;
}
