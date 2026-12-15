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
      require(ctx.user?.status === "ACTIVE", "account active");
      require(ctx.user?.identityVerified, "id verified");
      require(ctx.user?.genderVerified, "women-only membership verified");
      require(ctx.user?.bankVerified, "bank account in your name");
      require(ctx.vehicle?.historyChecked, "history report");
      require(ctx.vehicle?.vinMatch, "vin matches rc1");
      require(ctx.vehicle?.engineNumberMatch, "engine number matches");
      require(!ctx.vehicle?.stolen, "not reported stolen");
      require(!ctx.vehicle?.writeOff, "not a write-off");
      require(
        !ctx.vehicle?.encumbrance || ctx.vehicle?.settlementLetterVerified,
        "finance settled or settlement letter verified",
      );
      require(ctx.vehicle?.inspectionPassed, "inspection passed");
      require(ctx.vehicle?.roadworthy, "roadworthy certificate valid");
      require(ctx.risk?.decision !== "BLOCK", "no risk block");
      break;
    }

    case "OFFER_ACCEPT": {
      require(ctx.user?.status === "ACTIVE", "buyer account active");
      require(ctx.user?.identityVerified, "buyer id verified");
      require(ctx.user?.genderVerified, "women-only membership verified");
      require(ctx.user?.sanctionsClear, "sanctions + pep clear");
      require(ctx.risk?.decision !== "BLOCK", "no risk block");
      break;
    }

    case "ESCROW_FUND": {
      require(ctx.deal?.agreementSigned, "sale agreement signed");
      require(ctx.vehicle?.inspectionPassed, "inspection passed");
      require(ctx.vehicle?.roadworthy, "roadworthy certificate valid");
      require(ctx.user?.identityVerified, "buyer id verified");
      require(ctx.risk?.decision === "ALLOW" || ctx.risk?.decision === "REVIEW", "no risk block");
      break;
    }

    case "HANDOVER": {
      require(ctx.deal?.fundsSecured, "funds secured");
      require(ctx.deal?.transferLodged, "ownership transfer lodged");
      require(ctx.user?.identityVerified, "id verified at handover");
      require(!ctx.deal?.disputeOpen, "no open dispute");
      break;
    }

    case "RELEASE_FUNDS": {
      require(ctx.deal?.fundsSecured, "funds in trust");
      require(ctx.deal?.transferLodged, "ownership transfer lodged");
      require(ctx.deal?.handoverConfirmed, "handover confirmed");
      require(ctx.deal?.disputeWindowElapsed, "7-day dispute window passed");
      require(!ctx.deal?.disputeOpen, "no open dispute");
      require(ctx.risk?.decision !== "BLOCK", "no risk block");
      break;
    }
  }

  return result(gate, missing);
}

export const GATE_LABELS: Record<Gate, string> = {
  LISTING_LIVE: "publish listing",
  OFFER_ACCEPT: "accept an offer",
  ESCROW_FUND: "lock the money",
  HANDOVER: "hand over the car",
  RELEASE_FUNDS: "release the funds",
};
