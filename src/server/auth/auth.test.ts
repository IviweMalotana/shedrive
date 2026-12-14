import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { normalisePhone } from "./crypto";
import { requestOtp, verifyOtp } from "./otp";
import {
  createSession,
  getSessionWithUser,
  isStepUp,
  markStepUp,
  revokeSession,
} from "./sessions";
import { resetRepo } from "@/server/repo";
import { resetRateLimits } from "./rateLimit";
import { STEP_UP_TTL_MS, stepUpSatisfies } from "@/domain/auth";

beforeEach(() => {
  delete process.env.DATABASE_URL;
  process.env.AUTH_DEV_ECHO_OTP = "true";
  resetRepo();
  resetRateLimits();
});

test("normalises South African phone numbers", () => {
  assert.equal(normalisePhone("082 000 0001"), "+27820000001");
  assert.equal(normalisePhone("+27 82 000 0001"), "+27820000001");
  assert.equal(normalisePhone("0027820000001"), "+27820000001");
  assert.throws(() => normalisePhone("123"));
});

test("OTP request and verify signs in a seeded user", async () => {
  const request = await requestOtp({ phone: "0820000001", purpose: "LOGIN" });
  assert.ok(request.challengeId);
  assert.ok(request.devCode, "development mode returns the code");

  const wrong = await verifyOtp({
    challengeId: request.challengeId,
    code: request.devCode === "000000" ? "111111" : "000000",
    purpose: "LOGIN",
  });
  assert.equal(wrong.ok, false);

  const good = await verifyOtp({
    challengeId: request.challengeId,
    code: request.devCode!,
    purpose: "LOGIN",
  });
  assert.equal(good.ok, true);
  if (good.ok) assert.equal(good.userId, "usr_thandi");
});

test("an OTP cannot be reused", async () => {
  const request = await requestOtp({ phone: "0820000001", purpose: "LOGIN" });
  const first = await verifyOtp({
    challengeId: request.challengeId,
    code: request.devCode!,
    purpose: "LOGIN",
  });
  assert.equal(first.ok, true);
  const second = await verifyOtp({
    challengeId: request.challengeId,
    code: request.devCode!,
    purpose: "LOGIN",
  });
  assert.equal(second.ok, false);
});

test("OTP attempts are capped", async () => {
  const request = await requestOtp({ phone: "0820000001", purpose: "LOGIN" });
  const wrongCode = request.devCode === "000000" ? "111111" : "000000";
  let last;
  for (let i = 0; i < 6; i++) {
    last = await verifyOtp({
      challengeId: request.challengeId,
      code: wrongCode,
      purpose: "LOGIN",
    });
  }
  assert.equal(last?.ok, false);
  if (last && !last.ok) assert.equal(last.reason, "too_many");
});

test("sessions resolve, revoke and carry step-up grants", async () => {
  const created = await createSession("usr_thandi", "OTP");
  const context = await getSessionWithUser(created.token);
  assert.equal(context?.user.id, "usr_thandi");
  assert.equal(isStepUp(context!.session), false);

  await markStepUp(created.session.id, STEP_UP_TTL_MS, "OTP");
  const stepped = await getSessionWithUser(created.token);
  assert.equal(isStepUp(stepped!.session), true);

  await revokeSession(created.session.id);
  assert.equal(await getSessionWithUser(created.token), null);
});

test("passkey grants are required for privileged step-up", () => {
  const future = new Date(Date.now() + 60_000).toISOString();
  const past = new Date(Date.now() - 1_000).toISOString();

  assert.equal(stepUpSatisfies({ stepUpUntil: future, stepUpMethod: "OTP" }, "PASSKEY"), false);
  assert.equal(
    stepUpSatisfies({ stepUpUntil: future, stepUpMethod: "PASSKEY" }, "PASSKEY"),
    true,
  );
  assert.equal(stepUpSatisfies({ stepUpUntil: future, stepUpMethod: "OTP" }, "ANY"), true);
  assert.equal(
    stepUpSatisfies({ stepUpUntil: past, stepUpMethod: "PASSKEY" }, "ANY"),
    false,
  );
});

test("unknown phone numbers get a challenge but cannot sign in", async () => {
  const request = await requestOtp({ phone: "0829999999", purpose: "LOGIN" });
  const result = await verifyOtp({
    challengeId: request.challengeId,
    code: request.devCode!,
    purpose: "LOGIN",
  });
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.userId, undefined);
});
