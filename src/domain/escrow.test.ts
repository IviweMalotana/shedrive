import test from "node:test";
import assert from "node:assert/strict";
import { canTransition, nextHappyPath, transition } from "./deal";
import type { GateContext } from "./gates";

const fullGate: GateContext = {
  user: {
    identityVerified: true,
    genderVerified: true,
    bankVerified: true,
    sanctionsClear: true,
    status: "ACTIVE",
  },
  vehicle: {
    historyChecked: true,
    vinMatch: true,
    engineNumberMatch: true,
    stolen: false,
    writeOff: false,
    encumbrance: false,
    inspectionPassed: true,
    roadworthy: true,
  },
  deal: {
    agreementSigned: true,
    fundsSecured: true,
    transferLodged: true,
    handoverConfirmed: true,
    disputeOpen: false,
    disputeWindowElapsed: true,
  },
  risk: { decision: "ALLOW", band: "LOW" },
};

test("cash deal walks the full happy path", () => {
  const path = [
    "OFFER_ACCEPTED",
    "BUYER_VERIFIED",
    "SALE_AGREEMENT_SIGNED",
    "INSPECTION_PASSED",
    "FUNDS_SECURED",
    "TRANSFER_LODGED",
    "HANDOVER_CONFIRMED",
    "FUNDS_RELEASED",
    "COMPLETED",
  ] as const;

  const actorFor: Record<string, "SYSTEM" | "BUYER" | "ATTORNEY"> = {
    BUYER_VERIFIED: "SYSTEM",
    SALE_AGREEMENT_SIGNED: "BUYER",
    INSPECTION_PASSED: "SYSTEM",
    FUNDS_SECURED: "ATTORNEY",
    TRANSFER_LODGED: "ATTORNEY",
    HANDOVER_CONFIRMED: "BUYER",
    FUNDS_RELEASED: "ATTORNEY",
    COMPLETED: "SYSTEM",
  };

  for (let i = 0; i < path.length - 1; i++) {
    const from = path[i]!;
    const to = path[i + 1]!;
    const res = transition(from, to, {
      paymentRoute: "ATTORNEY_TRUST",
      actorRole: actorFor[to] ?? "SYSTEM",
      gate: fullGate,
      funded: i >= 4,
    });
    assert.equal(res.ok, true, `${from} -> ${to}: ${JSON.stringify(res)}`);
  }
});

test("a seller cannot release funds to themselves", () => {
  const res = transition("HANDOVER_CONFIRMED", "FUNDS_RELEASED", {
    paymentRoute: "ATTORNEY_TRUST",
    actorRole: "SELLER",
    gate: fullGate,
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.code, "ROLE_NOT_PERMITTED");
});

test("finance states require the bank-finance route", () => {
  const res = transition("BUYER_VERIFIED", "FINANCE_APPLIED", {
    paymentRoute: "ATTORNEY_TRUST",
    actorRole: "SYSTEM",
    gate: fullGate,
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.code, "FINANCE_ROUTE_REQUIRED");

  const ok = transition("BUYER_VERIFIED", "FINANCE_APPLIED", {
    paymentRoute: "BANK_FINANCE",
    actorRole: "SYSTEM",
    gate: fullGate,
  });
  assert.equal(ok.ok, true);
});

test("escrow funding is refused until the inspection gate passes", () => {
  const res = transition("INSPECTION_PASSED", "FUNDS_SECURED", {
    paymentRoute: "ATTORNEY_TRUST",
    actorRole: "SYSTEM",
    gate: { ...fullGate, vehicle: { ...fullGate.vehicle, inspectionPassed: false } },
  });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.code, "GATE_FAILED");
    assert.ok(res.missing?.includes("Independent inspection passed"));
  }
});

test("funds cannot be released before ownership transfer is lodged", () => {
  const res = transition("HANDOVER_CONFIRMED", "FUNDS_RELEASED", {
    paymentRoute: "ATTORNEY_TRUST",
    actorRole: "SYSTEM",
    gate: { ...fullGate, deal: { ...fullGate.deal, transferLodged: false } },
  });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.code, "GATE_FAILED");
    assert.ok(res.missing?.includes("Change of ownership lodged"));
  }
});

test("funds cannot be released while a dispute is open", () => {
  const res = transition("HANDOVER_CONFIRMED", "FUNDS_RELEASED", {
    paymentRoute: "ATTORNEY_TRUST",
    actorRole: "SYSTEM",
    gate: { ...fullGate, deal: { ...fullGate.deal, disputeOpen: true } },
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.ok(res.missing?.includes("No open dispute"));
});

test("a funded deal cannot be cancelled by a party, only an admin", () => {
  const buyer = transition("DISPUTED", "CANCELLED", {
    paymentRoute: "ATTORNEY_TRUST",
    actorRole: "BUYER",
    gate: fullGate,
    funded: true,
  });
  assert.equal(buyer.ok, false);
  if (!buyer.ok) assert.equal(buyer.code, "ROLE_NOT_PERMITTED");

  const admin = transition("DISPUTED", "CANCELLED", {
    paymentRoute: "ATTORNEY_TRUST",
    actorRole: "ADMIN",
    gate: fullGate,
    funded: true,
  });
  assert.equal(admin.ok, true);
});

test("illegal transitions are rejected", () => {
  assert.equal(canTransition("COMPLETED", "FUNDS_RELEASED"), false);
  const res = transition("COMPLETED", "FUNDS_RELEASED", {
    paymentRoute: "ATTORNEY_TRUST",
    actorRole: "ADMIN",
    gate: fullGate,
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.code, "ILLEGAL_TRANSITION");
});

test("next happy path skips finance for cash deals", () => {
  assert.equal(nextHappyPath("BUYER_VERIFIED", "ATTORNEY_TRUST"), "SALE_AGREEMENT_SIGNED");
  assert.equal(nextHappyPath("BUYER_VERIFIED", "BANK_FINANCE"), "FINANCE_APPLIED");
});
