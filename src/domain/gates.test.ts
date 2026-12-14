import test from "node:test";
import assert from "node:assert/strict";
import { checkGate, type GateContext } from "./gates";

const clean: GateContext = {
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

test("a fully verified seller may publish", () => {
  assert.deepEqual(checkGate("LISTING_LIVE", clean), {
    gate: "LISTING_LIVE",
    allowed: true,
    missing: [],
  });
});

test("listing is blocked without membership and bank verification", () => {
  const res = checkGate("LISTING_LIVE", {
    ...clean,
    user: { ...clean.user, genderVerified: false, bankVerified: false },
  });
  assert.equal(res.allowed, false);
  assert.ok(res.missing.includes("Women-only membership verification"));
  assert.ok(res.missing.includes("Verified bank account in the seller's name"));
});

test("a write-off can never be published", () => {
  const res = checkGate("LISTING_LIVE", {
    ...clean,
    vehicle: { ...clean.vehicle, writeOff: true },
  });
  assert.equal(res.allowed, false);
  assert.ok(res.missing.includes("Vehicle not a write-off"));
});

test("financed vehicle needs a verified settlement letter", () => {
  const blocked = checkGate("LISTING_LIVE", {
    ...clean,
    vehicle: { ...clean.vehicle, encumbrance: true, settlementLetterVerified: false },
  });
  assert.equal(blocked.allowed, false);

  const ok = checkGate("LISTING_LIVE", {
    ...clean,
    vehicle: { ...clean.vehicle, encumbrance: true, settlementLetterVerified: true },
  });
  assert.equal(ok.allowed, true);
});

test("a risk block overrides otherwise complete documents", () => {
  const res = checkGate("LISTING_LIVE", {
    ...clean,
    risk: { decision: "BLOCK", band: "CRITICAL" },
  });
  assert.equal(res.allowed, false);
  assert.ok(res.missing.includes("Risk assessment not blocked"));
});

test("release needs everything: funds, transfer, handover, window, no dispute", () => {
  const res = checkGate("RELEASE_FUNDS", {
    ...clean,
    deal: {
      agreementSigned: true,
      fundsSecured: false,
      transferLodged: false,
      handoverConfirmed: false,
      disputeOpen: true,
      disputeWindowElapsed: false,
    },
  });
  assert.equal(res.allowed, false);
  assert.ok(res.missing.includes("Funds confirmed in trust"));
  assert.ok(res.missing.includes("Change of ownership lodged"));
  assert.ok(res.missing.includes("Handover confirmed by both parties"));
  assert.ok(res.missing.includes("Dispute window elapsed"));
  assert.ok(res.missing.includes("No open dispute"));
});
