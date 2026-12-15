// ---------------------------------------------------------------------------
// Verification gates
//
// A gate is a hard checkpoint. The UI can say "almost there"; the server must
// refuse to advance if any requirement is missing. Gates are deliberately
// separate from risk scoring: risk decides whether a human looks, gates decide
// whether the transaction is structurally allowed.
// ---------------------------------------------------------------------------

import type { RiskAssessment } from "./types";

export type Gate =
  | "LISTING_LIVE"
  | "OFFER_ACCEPT"
  | "ESCROW_FUND"
  | "HANDOVER"
  | "RELEASE_FUNDS";

export interface GateContext {
  user?: {
    identityVerified?: boolean;
    genderVerified?: boolean;
    bankVerified?: boolean;
    sanctionsClear?: boolean;
    status?: "ACTIVE" | "SUSPENDED" | "CLOSED";
  };
  vehicle?: {
    historyChecked?: boolean;
    vinMatch?: boolean;
    engineNumberMatch?: boolean;
    stolen?: boolean;
    writeOff?: boolean;
    encumbrance?: boolean;
    settlementLetterVerified?: boolean;
    inspectionPassed?: boolean;
    roadworthy?: boolean;
  };
  deal?: {
    agreementSigned?: boolean;
    fundsSecured?: boolean;
    transferLodged?: boolean;
    handoverConfirmed?: boolean;
    disputeOpen?: boolean;
    disputeWindowElapsed?: boolean;
  };
  risk?: Pick<RiskAssessment, "decision" | "band">;
}

export interface GateResult {
  gate: Gate;
  allowed: boolean;
  /** Human-readable requirements that are not yet satisfied. */
  missing: string[];
}

function result(gate: Gate, missing: string[]): GateResult {
  return { gate, allowed: missing.length === 0, missing };
}

export function checkGate(gate: Gate, ctx: GateContext): GateResult {
  const missing: string[] = [];

  const require = (condition: boolean | undefined, label: string) => {
    if (!condition) missing.push(label);
  };

  switch (gate) {
    case "LISTING_LIVE": {
      require(ctx.user?.status === "ACTIVE", "Active account");
      require(ctx.user?.identityVerified, "Verified identity (liveness + ID match)");
      require(ctx.user?.genderVerified, "Women-only membership verification");
      require(ctx.user?.bankVerified, "Verified bank account in the seller's name");
      require(ctx.vehicle?.historyChecked, "Vehicle history report");
      require(ctx.vehicle?.vinMatch, "VIN matches RC1 and history report");
      require(ctx.vehicle?.engineNumberMatch, "Engine number matches documents");
      require(!ctx.vehicle?.stolen, "Vehicle not reported stolen");
      require(!ctx.vehicle?.writeOff, "Vehicle not a write-off");
      require(
        !ctx.vehicle?.encumbrance || ctx.vehicle?.settlementLetterVerified,
        "Finance settled or verified settlement letter",
      );
      require(ctx.vehicle?.inspectionPassed, "Independent inspection passed");
      require(ctx.vehicle?.roadworthy, "Valid roadworthy certificate");
      require(ctx.risk?.decision !== "BLOCK", "Risk assessment not blocked");
      break;
    }

    case "OFFER_ACCEPT": {
      require(ctx.user?.status === "ACTIVE", "Active buyer account");
      require(ctx.user?.identityVerified, "Verified buyer identity");
      require(ctx.user?.genderVerified, "Women-only membership verification");
      require(ctx.user?.sanctionsClear, "Sanctions and PEP screening clear");
      require(ctx.risk?.decision !== "BLOCK", "Risk assessment not blocked");
      break;
    }

    case "ESCROW_FUND": {
      require(ctx.deal?.agreementSigned, "Signed sale agreement");
      require(ctx.vehicle?.inspectionPassed, "Independent inspection passed");
      require(ctx.vehicle?.roadworthy, "Valid roadworthy certificate");
      require(ctx.user?.identityVerified, "Verified buyer identity");
      require(ctx.risk?.decision === "ALLOW" || ctx.risk?.decision === "REVIEW", "Risk not blocked");
      break;
    }

    case "HANDOVER": {
      require(ctx.deal?.fundsSecured, "Funds secured in trust or bank-approved");
      require(ctx.deal?.transferLodged, "Change of ownership lodged");
      require(ctx.user?.identityVerified, "Identity verified at handover");
      require(!ctx.deal?.disputeOpen, "No open dispute");
      break;
    }

    case "RELEASE_FUNDS": {
      require(ctx.deal?.fundsSecured, "Funds confirmed in trust");
      require(ctx.deal?.transferLodged, "Change of ownership lodged");
      require(ctx.deal?.handoverConfirmed, "Handover confirmed by both parties");
      require(ctx.deal?.disputeWindowElapsed, "Dispute window elapsed");
      require(!ctx.deal?.disputeOpen, "No open dispute");
      require(ctx.risk?.decision !== "BLOCK", "Risk assessment not blocked");
      break;
    }
  }

  return result(gate, missing);
}

export const GATE_LABELS: Record<Gate, string> = {
  LISTING_LIVE: "Publish listing",
  OFFER_ACCEPT: "Accept an offer",
  ESCROW_FUND: "Fund the escrow",
  HANDOVER: "Hand over the vehicle",
  RELEASE_FUNDS: "Release funds to the seller",
};
