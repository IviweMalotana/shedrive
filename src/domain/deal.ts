// ---------------------------------------------------------------------------
// Deal / escrow state machine
//
// Money only moves on a valid edge, and only when the matching gate passes.
// The mapping below is the single source of truth for the deal lifecycle.
// ---------------------------------------------------------------------------

import { checkGate, type GateContext } from "./gates";
import type { DealState, PaymentRoute, UserRole } from "./types";

export const DEAL_STATES: DealState[] = [
  "OFFER_ACCEPTED",
  "BUYER_VERIFIED",
  "FINANCE_APPLIED",
  "FINANCE_APPROVED",
  "SALE_AGREEMENT_SIGNED",
  "INSPECTION_PASSED",
  "FUNDS_SECURED",
  "TRANSFER_LODGED",
  "HANDOVER_CONFIRMED",
  "FUNDS_RELEASED",
  "COMPLETED",
  "DISPUTED",
  "REFUNDED",
  "CANCELLED",
];

export const DEAL_TRANSITIONS: Record<DealState, DealState[]> = {
  OFFER_ACCEPTED: ["BUYER_VERIFIED", "CANCELLED"],
  BUYER_VERIFIED: ["FINANCE_APPLIED", "SALE_AGREEMENT_SIGNED", "CANCELLED"],
  FINANCE_APPLIED: ["FINANCE_APPROVED", "CANCELLED"],
  FINANCE_APPROVED: ["SALE_AGREEMENT_SIGNED", "CANCELLED"],
  SALE_AGREEMENT_SIGNED: ["INSPECTION_PASSED", "CANCELLED"],
  INSPECTION_PASSED: ["FUNDS_SECURED", "CANCELLED"],
  FUNDS_SECURED: ["TRANSFER_LODGED", "DISPUTED", "REFUNDED"],
  TRANSFER_LODGED: ["HANDOVER_CONFIRMED", "DISPUTED"],
  HANDOVER_CONFIRMED: ["FUNDS_RELEASED", "DISPUTED"],
  FUNDS_RELEASED: ["COMPLETED", "DISPUTED"],
  COMPLETED: [],
  DISPUTED: ["FUNDS_RELEASED", "REFUNDED", "CANCELLED"],
  REFUNDED: [],
  CANCELLED: [],
};

/** The gate that must pass before entering a state, if any. */
export const GATE_FOR_STATE: Partial<Record<DealState, Parameters<typeof checkGate>[0]>> = {
  FUNDS_SECURED: "ESCROW_FUND",
  HANDOVER_CONFIRMED: "HANDOVER",
  FUNDS_RELEASED: "RELEASE_FUNDS",
};

type ActorRole = UserRole | "SYSTEM" | "ATTORNEY";

/**
 * Who may move a deal into a given state. This is the separation-of-duties
 * control: the party who benefits from a step cannot also authorise it.
 */
export const TRANSITION_ROLES: Partial<Record<DealState, ActorRole[]>> = {
  BUYER_VERIFIED: ["SYSTEM", "ADMIN"],
  FINANCE_APPLIED: ["BUYER", "BOTH", "SYSTEM"],
  FINANCE_APPROVED: ["SYSTEM", "ADMIN"],
  SALE_AGREEMENT_SIGNED: ["BUYER", "SELLER", "BOTH", "ADMIN"],
  INSPECTION_PASSED: ["SYSTEM", "ADMIN"],
  FUNDS_SECURED: ["ATTORNEY", "SYSTEM", "ADMIN"],
  TRANSFER_LODGED: ["ATTORNEY", "SYSTEM", "ADMIN"],
  HANDOVER_CONFIRMED: ["BUYER", "SELLER", "BOTH", "ADMIN"],
  FUNDS_RELEASED: ["ATTORNEY", "SYSTEM", "ADMIN"],
  COMPLETED: ["SYSTEM", "ADMIN"],
  DISPUTED: ["BUYER", "SELLER", "BOTH", "ADMIN"],
  REFUNDED: ["ATTORNEY", "ADMIN"],
  CANCELLED: ["BUYER", "SELLER", "BOTH", "ADMIN"],
};

export interface TransitionContext {
  paymentRoute: PaymentRoute;
  actorRole: UserRole | "SYSTEM" | "ATTORNEY";
  gate?: GateContext;
  /** Deal has reached a funded state; cancellation now requires an admin. */
  funded?: boolean;
}

export type TransitionResult =
  | { ok: true; next: DealState }
  | { ok: false; code: TransitionErrorCode; message: string; missing?: string[] };

export type TransitionErrorCode =
  | "UNKNOWN_STATE"
  | "ILLEGAL_TRANSITION"
  | "FINANCE_ROUTE_REQUIRED"
  | "FINANCE_ROUTE_NOT_APPLICABLE"
  | "GATE_FAILED"
  | "ROLE_NOT_PERMITTED";

const FINANCE_STATES: DealState[] = ["FINANCE_APPLIED", "FINANCE_APPROVED"];

export function canTransition(from: DealState, to: DealState): boolean {
  const allowed = DEAL_TRANSITIONS[from];
  return Boolean(allowed?.includes(to));
}

export function transition(
  from: DealState,
  to: DealState,
  ctx: TransitionContext,
): TransitionResult {
  if (!DEAL_STATES.includes(from) || !DEAL_STATES.includes(to)) {
    return { ok: false, code: "UNKNOWN_STATE", message: `Unknown state ${from} -> ${to}` };
  }

  if (!canTransition(from, to)) {
    return {
      ok: false,
      code: "ILLEGAL_TRANSITION",
      message: `Cannot move from ${from} to ${to}`,
    };
  }

  if (FINANCE_STATES.includes(to) && ctx.paymentRoute !== "BANK_FINANCE") {
    return {
      ok: false,
      code: "FINANCE_ROUTE_REQUIRED",
      message: "Finance states require a bank-financed deal",
    };
  }

  const allowedRoles = TRANSITION_ROLES[to];
  if (allowedRoles && !allowedRoles.includes(ctx.actorRole)) {
    return {
      ok: false,
      code: "ROLE_NOT_PERMITTED",
      message: `${ctx.actorRole} may not move a deal to ${to}. This step belongs to another party.`,
    };
  }

  if (to === "FUNDS_SECURED" && ctx.paymentRoute === "BANK_FINANCE") {
    // Financed deals do not fund an attorney trust; the bank instructs payout.
    // We still require the agreement + inspection gate to pass.
  }

  if (to === "CANCELLED" && ctx.funded && ctx.actorRole !== "ADMIN") {
    return {
      ok: false,
      code: "ROLE_NOT_PERMITTED",
      message: "A funded deal can only be cancelled by an administrator after refund",
    };
  }

  if (to === "REFUNDED" && ctx.actorRole !== "ADMIN" && ctx.actorRole !== "ATTORNEY") {
    return {
      ok: false,
      code: "ROLE_NOT_PERMITTED",
      message: "Only an administrator or the escrow attorney can refund",
    };
  }

  const gateName = GATE_FOR_STATE[to];
  if (gateName) {
    const gate = checkGate(gateName, ctx.gate ?? {});
    if (!gate.allowed) {
      return {
        ok: false,
        code: "GATE_FAILED",
        message: `Requirements not met for ${gateName}`,
        missing: gate.missing,
      };
    }
  }

  return { ok: true, next: to };
}

/** Compute the next happy-path state for the UI. */
export function nextHappyPath(
  state: DealState,
  paymentRoute: PaymentRoute,
): DealState | null {
  const path: DealState[] =
    paymentRoute === "BANK_FINANCE"
      ? [
          "OFFER_ACCEPTED",
          "BUYER_VERIFIED",
          "FINANCE_APPLIED",
          "FINANCE_APPROVED",
          "SALE_AGREEMENT_SIGNED",
          "INSPECTION_PASSED",
          "FUNDS_SECURED",
          "TRANSFER_LODGED",
          "HANDOVER_CONFIRMED",
          "FUNDS_RELEASED",
          "COMPLETED",
        ]
      : [
          "OFFER_ACCEPTED",
          "BUYER_VERIFIED",
          "SALE_AGREEMENT_SIGNED",
          "INSPECTION_PASSED",
          "FUNDS_SECURED",
          "TRANSFER_LODGED",
          "HANDOVER_CONFIRMED",
          "FUNDS_RELEASED",
          "COMPLETED",
        ];

  const index = path.indexOf(state);
  if (index === -1) return null;
  return path[index + 1] ?? null;
}

/** Human labels used in the deal room. Lowercase on purpose. */
export const DEAL_STATE_LABELS: Record<DealState, string> = {
  OFFER_ACCEPTED: "offer accepted",
  BUYER_VERIFIED: "buyer verified",
  FINANCE_APPLIED: "finance applied",
  FINANCE_APPROVED: "finance approved",
  SALE_AGREEMENT_SIGNED: "agreement signed",
  INSPECTION_PASSED: "inspection passed",
  FUNDS_SECURED: "funds in trust",
  TRANSFER_LODGED: "ownership lodged",
  HANDOVER_CONFIRMED: "handover done",
  FUNDS_RELEASED: "funds released",
  COMPLETED: "done",
  DISPUTED: "in dispute",
  REFUNDED: "refunded",
  CANCELLED: "cancelled",
};

export const NEXT_ACTION_LABELS: Partial<Record<DealState, string>> = {
  BUYER_VERIFIED: "verify the buyer",
  FINANCE_APPLIED: "apply for finance",
  FINANCE_APPROVED: "confirm finance",
  SALE_AGREEMENT_SIGNED: "sign the agreement",
  INSPECTION_PASSED: "mark inspection passed",
  FUNDS_SECURED: "confirm the money's in trust",
  TRANSFER_LODGED: "lodge the transfer",
  HANDOVER_CONFIRMED: "confirm handover",
  FUNDS_RELEASED: "release the funds",
  COMPLETED: "wrap it up",
  DISPUTED: "open a dispute",
  REFUNDED: "refund the buyer",
  CANCELLED: "cancel the deal",
};
