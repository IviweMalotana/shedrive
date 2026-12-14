import test from "node:test";
import assert from "node:assert/strict";
import { assessContext, assessRisk, evaluateRules, RULES } from "./risk";

const now = "2026-12-13T10:00:00.000Z";

test("a clean context is allowed", () => {
  const res = assessContext("LISTING", "lst_clean", {
    now,
    user: { status: "ACTIVE", livenessPassed: true, idNameMatches: true, bankNameMatches: true },
    vehicle: { vinMatch: true, engineNumberMatch: true, stolen: false, writeOff: false },
  });
  assert.equal(res.score, 0);
  assert.equal(res.band, "LOW");
  assert.equal(res.decision, "ALLOW");
});

test("a stolen vehicle is a hard block regardless of score", () => {
  const res = assessContext("LISTING", "lst_stolen", {
    now,
    vehicle: { stolen: true, vinMatch: true },
  });
  assert.equal(res.decision, "BLOCK");
  assert.equal(res.band, "CRITICAL");
  const hit = res.signals.find((s) => s.ruleId === "VEH-002");
  assert.ok(hit);
  assert.equal(hit?.hardBlock, true);
});

test("stacking several medium signals escalates to review", () => {
  const res = assessContext("LISTING", "lst_stack", {
    now,
    user: {
      status: "ACTIVE",
      accountAgeHours: 10,
      listingsLast24h: 5,
      offPlatformContactAttempts: 3,
    },
    vehicle: {
      inspectionCompleted: false,
      stockPhotoMatches: 2,
      marketPriceCents: 30_000_000,
      askPriceCents: 18_000_000,
    },
  });
  // BEH-001 25 + BEH-002 20 + BEH-003 35 + BEH-006 25 + VEH-008 20 + VEH-009 20 = 145
  assert.ok(res.score >= 75);
  assert.equal(res.decision, "BLOCK");
  assert.ok(res.signals.length >= 5);
});

test("a sanctions hit blocks onboarding", () => {
  const res = assessContext("USER", "usr_sanctioned", {
    now,
    user: { status: "ACTIVE", onSanctionsList: true },
  });
  assert.equal(res.decision, "BLOCK");
  assert.ok(res.signals.some((s) => s.category === "SANCTIONS"));
});

test("third-party payer blocks release even with everything else clean", () => {
  const res = assessContext("DEAL", "deal_1", {
    now,
    payment: { payerNameMatchesBuyer: false },
    deal: { transferLodged: true, handoverConfirmed: true },
  });
  assert.equal(res.decision, "BLOCK");
  assert.equal(res.signals[0]?.ruleId, "PAY-001");
});

test("risk assessment exposes reasons for every signal", () => {
  const signals = evaluateRules({ now, vehicle: { writeOff: true, odometerRollback: true } });
  const res = assessRisk({ subjectType: "VEHICLE", subjectId: "veh_1", signals, now });
  assert.equal(res.reasons.length, signals.length);
  assert.ok(res.reasons.every((r) => r.includes(":")));
});

test("every rule has a unique id and positive weight", () => {
  const ids = new Set<string>();
  for (const r of RULES) {
    assert.ok(!ids.has(r.id), `duplicate rule ${r.id}`);
    ids.add(r.id);
    assert.ok(r.weight > 0);
    assert.ok(r.title.length > 0);
  }
});
