import { getRepo } from "@/server/repo";
import type { OtpChallenge, OtpPurpose } from "@/domain/auth";
import { OTP_MAX_ATTEMPTS, OTP_TTL_MS } from "@/domain/auth";
import { generateOtp, hmacHex, normalisePhone, otpPepper, safeEqual } from "./crypto";
import { rateLimit } from "./rateLimit";
import { smsSender } from "./sms";

export class RateLimitError extends Error {
  constructor(readonly retryAfterMs: number) {
    super("Too many requests");
    this.name = "RateLimitError";
  }
}

export interface OtpRequestInput {
  phone: string;
  purpose: OtpPurpose;
  ip?: string;
}

export interface OtpRequestResult {
  challengeId: string;
  expiresAt: string;
  /** Present only in development. Never in production. */
  devCode?: string;
}

export async function requestOtp(input: OtpRequestInput): Promise<OtpRequestResult> {
  const phone = normalisePhone(input.phone);

  const phoneLimit = await rateLimit(`otp:phone:${phone}`, 5, 60 * 60_000);
  if (!phoneLimit.ok) throw new RateLimitError(phoneLimit.retryAfterMs);
  if (input.ip) {
    const ipLimit = await rateLimit(`otp:ip:${input.ip}`, 20, 60 * 60_000);
    if (!ipLimit.ok) throw new RateLimitError(ipLimit.retryAfterMs);
  }

  const repo = await getRepo();
  const db = await repo.loadAll();
  const user = db.users.find((u) => u.phone === phone && u.status === "ACTIVE");

  const code = generateOtp();
  const now = new Date();
  const challenge: OtpChallenge = {
    id: `otp_${now.getTime().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    phone,
    userId: user?.id,
    codeHash: hmacHex(otpPepper(), `${input.purpose}:${phone}:${code}`),
    purpose: input.purpose,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + OTP_TTL_MS).toISOString(),
    attempts: 0,
    maxAttempts: OTP_MAX_ATTEMPTS,
  };
  await repo.insert("otpChallenges", challenge);

  await smsSender().send(
    phone,
    `Your SheDrive verification code is ${code}. It expires in 5 minutes. Do not share it.`,
  );

  const echo =
    process.env.AUTH_DEV_ECHO_OTP !== "false" && process.env.NODE_ENV !== "production";

  return {
    challengeId: challenge.id,
    expiresAt: challenge.expiresAt,
    devCode: echo ? code : undefined,
  };
}

export type OtpFailure = "not_found" | "expired" | "too_many" | "invalid";

export type OtpResult =
  | { ok: true; userId?: string; phone: string; challengeId: string }
  | { ok: false; reason: OtpFailure };

export async function verifyOtp(input: {
  challengeId: string;
  code: string;
  purpose: OtpPurpose;
}): Promise<OtpResult> {
  const repo = await getRepo();

  return repo.transaction(async (tx) => {
    const db = await tx.loadAll();
    const challenge = db.otpChallenges.find((c) => c.id === input.challengeId);
    if (!challenge || challenge.purpose !== input.purpose) {
      return { ok: false as const, reason: "not_found" as const };
    }
    if (challenge.consumedAt) return { ok: false as const, reason: "invalid" as const };
    if (Date.parse(challenge.expiresAt) <= Date.now()) {
      return { ok: false as const, reason: "expired" as const };
    }
    if (challenge.attempts >= challenge.maxAttempts) {
      return { ok: false as const, reason: "too_many" as const };
    }

    const nextAttempts = challenge.attempts + 1;
    await tx.update("otpChallenges", challenge.id, { attempts: nextAttempts });

    const expected = hmacHex(otpPepper(), `${input.purpose}:${challenge.phone}:${input.code}`);
    if (!safeEqual(expected, challenge.codeHash)) {
      return {
        ok: false as const,
        reason: nextAttempts >= challenge.maxAttempts ? ("too_many" as const) : ("invalid" as const),
      };
    }

    await tx.update("otpChallenges", challenge.id, {
      consumedAt: new Date().toISOString(),
    });

    return {
      ok: true as const,
      userId: challenge.userId,
      phone: challenge.phone,
      challengeId: challenge.id,
    };
  });
}
