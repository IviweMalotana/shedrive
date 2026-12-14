// ---------------------------------------------------------------------------
// Fraud / risk rules engine
//
// Deterministic, explainable, auditable. Every decision is a list of named
// signals with evidence. No "black box" score without reasons.
// ---------------------------------------------------------------------------

import type {
  FraudCategory,
  FraudSignal,
  RiskAssessment,
  RiskAssessmentInput,
  RiskBand,
  RiskDecision,
  RiskSubjectType,
  Severity,
} from "./types";

export interface RiskContext {
  now: string;
  user?: {
    id?: string;
    status?: "ACTIVE" | "SUSPENDED" | "CLOSED";
    livenessPassed?: boolean;
    idNameMatches?: boolean;
    bankNameMatches?: boolean;
    duplicateIdentity?: boolean;
    identityVerified?: boolean;
    genderVerified?: boolean;
    sanctionsClear?: boolean;
    isPep?: boolean;
    onSanctionsList?: boolean;
    accountAgeHours?: number;
    listingsLast24h?: number;
    accountsOnDevice?: number;
    offPlatformContactAttempts?: number;
    impossibleGeoVelocity?: boolean;
  };
  vehicle?: {
    vinMatch?: boolean;
    engineNumberMatch?: boolean;
    stolen?: boolean;
    writeOff?: boolean;
    encumbrance?: boolean;
    settlementLetterVerified?: boolean;
    odometerRollback?: boolean;
    registeredOwnerName?: string;
    sellerName?: string;
    duplicateVinListings?: number;
    stockPhotoMatches?: number;
    inspectionCompleted?: boolean;
    marketPriceCents?: number;
    askPriceCents?: number;
  };
  payment?: {
    payerNameMatchesBuyer?: boolean;
    method?: "EFT" | "CARD" | "CASH" | "BANK_FINANCE" | "PROOF_SCREENSHOT";
    bankDetailsChangedWithin24h?: boolean;
  };
  deal?: {
    state?: string;
    transferLodged?: boolean;
    handoverConfirmed?: boolean;
    disputeOpen?: boolean;
  };
}

export interface Rule {
  id: string;
  category: FraudCategory;
  severity: Severity;
  weight: number;
  hardBlock: boolean;
  title: string;
  description: string;
  evaluate(ctx: RiskContext): { detail: string; evidence?: Record<string, unknown> } | null;
}

function rule(
  id: string,
  category: FraudCategory,
  severity: Severity,
  weight: number,
  title: string,
  description: string,
  evaluate: Rule["evaluate"],
  hardBlock = false,
): Rule {
  return { id, category, severity, weight, hardBlock, title, description, evaluate };
}

export const RULES: Rule[] = [
  // -------------------------------------------------------------------------
  // Identity
  // -------------------------------------------------------------------------
  rule(
    "ID-001",
    "IDENTITY",
    "CRITICAL",
    100,
    "Liveness check failed",
    "The selfie/liveness check did not pass, or the face did not match the ID photo.",
    (c) => (c.user?.livenessPassed === false ? { detail: "Provider reported liveness=false" } : null),
    true,
  ),
  rule(
    "ID-002",
    "IDENTITY",
    "HIGH",
    40,
    "Identity name mismatch",
    "The name on the submitted ID does not match the account or the vehicle registration.",
    (c) => (c.user?.idNameMatches === false ? { detail: "Name on ID differs from account/RC1" } : null),
  ),
  rule(
    "ID-003",
    "IDENTITY",
    "HIGH",
    45,
    "Bank account name mismatch",
    "The bank account holder name does not match the verified identity. Payouts are blocked.",
    (c) =>
      c.user?.bankNameMatches === false
        ? { detail: "Account holder name differs from verified ID" }
        : null,
  ),
  rule(
    "ID-004",
    "IDENTITY",
    "CRITICAL",
    100,
    "Duplicate identity across accounts",
    "The same verified identity is linked to more than one active account.",
    (c) => (c.user?.duplicateIdentity ? { detail: "Identity hash collision across accounts" } : null),
    true,
  ),
  rule(
    "ID-005",
    "IDENTITY",
    "CRITICAL",
    100,
    "Account suspended",
    "The account was suspended for a prior trust or safety violation.",
    (c) => (c.user?.status === "SUSPENDED" ? { detail: "User status = SUSPENDED" } : null),
    true,
  ),

  // -------------------------------------------------------------------------
  // Vehicle
  // -------------------------------------------------------------------------
  rule(
    "VEH-001",
    "VEHICLE",
    "CRITICAL",
    100,
    "VIN mismatch",
    "The VIN on the vehicle does not match the RC1 or the vehicle history report.",
    (c) => (c.vehicle?.vinMatch === false ? { detail: "VIN mismatch between document and unit" } : null),
    true,
  ),
  rule(
    "VEH-002",
    "VEHICLE",
    "CRITICAL",
    100,
    "Vehicle reported stolen",
    "A stolen or hijacked flag is present on the vehicle record.",
    (c) => (c.vehicle?.stolen ? { detail: "Stolen flag present" } : null),
    true,
  ),
  rule(
    "VEH-003",
    "VEHICLE",
    "CRITICAL",
    100,
    "Write-off / salvage record",
    "The vehicle is recorded as a write-off or salvage repair.",
    (c) => (c.vehicle?.writeOff ? { detail: "Write-off flag present" } : null),
    true,
  ),
  rule(
    "VEH-004",
    "VEHICLE",
    "HIGH",
    45,
    "Active finance encumbrance",
    "A finance agreement or lien is still registered against the vehicle and no verified settlement letter exists.",
    (c) =>
      c.vehicle?.encumbrance && !c.vehicle?.settlementLetterVerified
        ? { detail: "Encumbrance active; settlement not verified with the bank" }
        : null,
  ),
  rule(
    "VEH-005",
    "VEHICLE",
    "HIGH",
    50,
    "Odometer rollback suspected",
    "Mileage is lower than a previously recorded reading.",
    (c) => (c.vehicle?.odometerRollback ? { detail: "Mileage regression detected" } : null),
  ),
  rule(
    "VEH-006",
    "VEHICLE",
    "HIGH",
    40,
    "Seller is not the registered owner",
    "The RC1 is not in the seller's name and no dealer-of-record is attached.",
    (c) => {
      if (!c.vehicle?.registeredOwnerName || !c.vehicle?.sellerName) return null;
      return c.vehicle.registeredOwnerName.trim().toLowerCase() !==
        c.vehicle.sellerName.trim().toLowerCase()
        ? {
            detail: "RC1 owner differs from seller",
            evidence: {
              registeredOwner: c.vehicle.registeredOwnerName,
              seller: c.vehicle.sellerName,
            },
          }
        : null;
    },
  ),
  rule(
    "VEH-007",
    "VEHICLE",
    "HIGH",
    55,
    "VIN listed more than once",
    "The same VIN appears on multiple active listings. Classic cloned-vehicle signal.",
    (c) =>
      (c.vehicle?.duplicateVinListings ?? 0) > 1
        ? { detail: `${c.vehicle?.duplicateVinListings} active listings share this VIN` }
        : null,
  ),
  rule(
    "VEH-008",
    "VEHICLE",
    "MEDIUM",
    20,
    "Stock or reused photos",
    "Listing images match images used on other listings or stock photo libraries.",
    (c) =>
      (c.vehicle?.stockPhotoMatches ?? 0) > 0
        ? { detail: `${c.vehicle?.stockPhotoMatches} image(s) matched elsewhere` }
        : null,
  ),
  rule(
    "VEH-009",
    "VEHICLE",
    "MEDIUM",
    20,
    "No independent inspection",
    "The vehicle has not passed an independent physical inspection and roadworthy check.",
    (c) => (c.vehicle?.inspectionCompleted === false ? { detail: "Inspection missing" } : null),
  ),
  rule(
    "VEH-010",
    "VEHICLE",
    "CRITICAL",
    100,
    "Engine number mismatch",
    "The engine number does not match the registration documents.",
    (c) =>
      c.vehicle?.engineNumberMatch === false
        ? { detail: "Engine number mismatch" }
        : null,
    true,
  ),

  // -------------------------------------------------------------------------
  // Behaviour
  // -------------------------------------------------------------------------
  rule(
    "BEH-001",
    "BEHAVIOUR",
    "MEDIUM",
    25,
    "Price far below market",
    "The asking price is more than 25% below the model's market range. Common bait pattern.",
    (c) => {
      if (!c.vehicle?.marketPriceCents || !c.vehicle?.askPriceCents) return null;
      return c.vehicle.askPriceCents < c.vehicle.marketPriceCents * 0.75
        ? {
            detail: "Ask price is >25% below market",
            evidence: {
              ask: c.vehicle.askPriceCents,
              market: c.vehicle.marketPriceCents,
            },
          }
        : null;
    },
  ),
  rule(
    "BEH-002",
    "BEHAVIOUR",
    "MEDIUM",
    20,
    "New account listing a high-value vehicle",
    "Account is under 72 hours old and the listing is above R200 000.",
    (c) => {
      const age = c.user?.accountAgeHours;
      const price = c.vehicle?.askPriceCents ?? 0;
      return age !== undefined && age < 72 && price >= 20_000_000
        ? { detail: "New account + high-value listing" }
        : null;
    },
  ),
  rule(
    "BEH-003",
    "BEHAVIOUR",
    "HIGH",
    35,
    "Listing velocity",
    "More than three listings created in 24 hours.",
    (c) =>
      (c.user?.listingsLast24h ?? 0) > 3
        ? { detail: `${c.user?.listingsLast24h} listings in 24h` }
        : null,
  ),
  rule(
    "BEH-004",
    "BEHAVIOUR",
    "HIGH",
    40,
    "Device shared across accounts",
    "One device fingerprint is linked to more than two accounts.",
    (c) =>
      (c.user?.accountsOnDevice ?? 0) > 2
        ? { detail: `${c.user?.accountsOnDevice} accounts on one device` }
        : null,
  ),
  rule(
    "BEH-005",
    "BEHAVIOUR",
    "MEDIUM",
    25,
    "Impossible travel",
    "Two sessions from geographically impossible locations within the session window.",
    (c) => (c.user?.impossibleGeoVelocity ? { detail: "Geo velocity impossible" } : null),
  ),
  rule(
    "BEH-006",
    "BEHAVIOUR",
    "MEDIUM",
    25,
    "Repeated attempts to move off-platform",
    "The user repeatedly tries to take the deal to WhatsApp or direct EFT.",
    (c) =>
      (c.user?.offPlatformContactAttempts ?? 0) >= 2
        ? { detail: `${c.user?.offPlatformContactAttempts} off-platform attempts` }
        : null,
  ),

  // -------------------------------------------------------------------------
  // Payment
  // -------------------------------------------------------------------------
  rule(
    "PAY-001",
    "PAYMENT",
    "HIGH",
    50,
    "Third-party payer",
    "Funds arrive from an account that is not in the buyer's verified name.",
    (c) =>
      c.payment?.payerNameMatchesBuyer === false
        ? { detail: "Payer name differs from verified buyer" }
        : null,
    true,
  ),
  rule(
    "PAY-002",
    "PAYMENT",
    "HIGH",
    40,
    "Proof of payment only",
    "Only a screenshot or PDF proof of payment exists. Release requires cleared funds in trust.",
    (c) =>
      c.payment?.method === "PROOF_SCREENSHOT"
        ? { detail: "No cleared-funds confirmation" }
        : null,
  ),
  rule(
    "PAY-003",
    "PAYMENT",
    "CRITICAL",
    80,
    "Bank details changed at the last minute",
    "Payout bank details were changed within 24 hours of release.",
    (c) =>
      c.payment?.bankDetailsChangedWithin24h
        ? { detail: "Beneficiary changed <24h before payout" }
        : null,
    true,
  ),
  rule(
    "PAY-004",
    "PAYMENT",
    "HIGH",
    40,
    "Cash proposed above reporting threshold",
    "A cash deal above R49 999.99 triggers FICA cash threshold reporting and is not permitted on-platform.",
    (c) =>
      c.payment?.method === "CASH"
        ? { detail: "Cash route attempted" }
        : null,
  ),

  // -------------------------------------------------------------------------
  // Transaction
  // -------------------------------------------------------------------------
  rule(
    "TXN-001",
    "TRANSACTION",
    "CRITICAL",
    100,
    "Release requested before ownership transfer",
    "Funds cannot be released before the change of ownership is lodged.",
    (c) =>
      c.deal &&
      c.deal.transferLodged === false &&
      (c.deal.state === "FUNDS_SECURED" || c.deal.state === "TRANSFER_LODGED")
        ? { detail: "Transfer not lodged" }
        : null,
    true,
  ),
  rule(
    "TXN-002",
    "TRANSACTION",
    "MEDIUM",
    20,
    "Handover at an unapproved location",
    "Handover is not at a partner dealership, police station, or approved safe zone.",
    (c) => (c.deal?.handoverConfirmed === false ? { detail: "Unapproved handover" } : null),
  ),
  rule(
    "TXN-003",
    "TRANSACTION",
    "HIGH",
    40,
    "Open dispute on the deal",
    "A dispute is open. Release is frozen until resolution.",
    (c) => (c.deal?.disputeOpen ? { detail: "Dispute open" } : null),
  ),

  // -------------------------------------------------------------------------
  // Sanctions
  // -------------------------------------------------------------------------
  rule(
    "SAN-001",
    "SANCTIONS",
    "CRITICAL",
    100,
    "Targeted sanctions match",
    "A match on a targeted financial sanctions list. Onboarding and payouts are blocked.",
    (c) => (c.user?.onSanctionsList ? { detail: "Sanctions list hit" } : null),
    true,
  ),
  rule(
    "SAN-002",
    "SANCTIONS",
    "MEDIUM",
    25,
    "Politically exposed person",
    "A PEP match requires enhanced due diligence before release.",
    (c) => (c.user?.isPep ? { detail: "PEP match requires EDD" } : null),
  ),
];

export function evaluateRules(ctx: RiskContext): FraudSignal[] {
  const signals: FraudSignal[] = [];
  for (const r of RULES) {
    const hit = r.evaluate(ctx);
    if (!hit) continue;
    signals.push({
      ruleId: r.id,
      category: r.category,
      severity: r.severity,
      weight: r.weight,
      title: r.title,
      detail: hit.detail,
      hardBlock: r.hardBlock,
      evidence: hit.evidence,
    });
  }
  return signals.sort((a, b) => b.weight - a.weight);
}

export function bandFor(score: number, hardBlock: boolean): RiskBand {
  if (hardBlock || score >= 75) return "CRITICAL";
  if (score >= 50) return "HIGH";
  if (score >= 25) return "MEDIUM";
  return "LOW";
}

export function decisionFor(band: RiskBand): RiskDecision {
  if (band === "CRITICAL") return "BLOCK";
  if (band === "HIGH") return "REVIEW";
  return "ALLOW";
}

export function assessRisk(input: RiskAssessmentInput): RiskAssessment {
  const now = input.now ?? new Date().toISOString();
  const signals = [...input.signals].sort((a, b) => b.weight - a.weight);
  const score = signals.reduce((sum, s) => sum + s.weight, 0);
  const hardBlock = signals.some((s) => s.hardBlock);
  const band = bandFor(score, hardBlock);
  const decision = decisionFor(band);
  return {
    id: input.id ?? `risk_${input.subjectType.toLowerCase()}_${input.subjectId}`,
    subjectType: input.subjectType,
    subjectId: input.subjectId,
    score,
    band,
    decision,
    signals,
    reasons: signals.map((s) => `${s.ruleId}: ${s.title} - ${s.detail}`),
    assessedAt: now,
    decidedBy: input.decidedBy ?? "SYSTEM",
  };
}

/** Convenience: evaluate a context and assess in one call. */
export function assessContext(
  subjectType: RiskSubjectType,
  subjectId: string,
  ctx: RiskContext,
): RiskAssessment {
  return assessRisk({
    subjectType,
    subjectId,
    signals: evaluateRules(ctx),
    now: ctx.now,
  });
}
