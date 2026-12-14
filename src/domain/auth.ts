import type { Iso } from "./types";

export type AuthMethod = "OTP" | "PASSKEY";
export type StepUpMethod = "OTP" | "PASSKEY";
export type StepUpRequirement = "ANY" | "PASSKEY";
export type OtpPurpose = "LOGIN" | "STEP_UP";

export interface Session {
  /** sha256 of the cookie token. The raw token is never stored. */
  id: string;
  userId: string;
  method: AuthMethod;
  createdAt: Iso;
  expiresAt: Iso;
  lastSeenAt: Iso;
  revokedAt?: Iso;
  /** Set by a fresh OTP or passkey assertion. */
  stepUpUntil?: Iso;
  stepUpMethod?: StepUpMethod;
  /** Pending WebAuthn challenge for registration. */
  challenge?: string;
  challengeExpiresAt?: Iso;
  ipHash?: string;
  userAgentHash?: string;
}

export interface OtpChallenge {
  id: string;
  phone: string;
  userId?: string;
  codeHash: string;
  purpose: OtpPurpose;
  createdAt: Iso;
  expiresAt: Iso;
  attempts: number;
  maxAttempts: number;
  consumedAt?: Iso;
}

export interface PasskeyCredential {
  /** base64url credential ID from the authenticator. */
  id: string;
  userId: string;
  /** base64url COSE public key. */
  publicKey: string;
  counter: number;
  transports?: string[];
  deviceType?: string;
  backedUp?: boolean;
  createdAt: Iso;
  lastUsedAt?: Iso;
}

export interface WebauthnChallenge {
  id: string;
  challenge: string;
  purpose: "REGISTER" | "LOGIN";
  userId?: string;
  createdAt: Iso;
  expiresAt: Iso;
  consumedAt?: Iso;
}

export const OTP_TTL_MS = 5 * 60_000;
export const OTP_MAX_ATTEMPTS = 5;
export const SESSION_TTL_MS = 7 * 24 * 60 * 60_000;
export const STEP_UP_TTL_MS = 10 * 60_000;
export const CHALLENGE_TTL_MS = 5 * 60_000;

export function stepUpSatisfies(
  session: { stepUpUntil?: string; stepUpMethod?: StepUpMethod },
  required: StepUpRequirement,
  now = Date.now(),
): boolean {
  if (!session.stepUpUntil || Date.parse(session.stepUpUntil) <= now) return false;
  if (required === "PASSKEY") return session.stepUpMethod === "PASSKEY";
  return session.stepUpMethod === "OTP" || session.stepUpMethod === "PASSKEY";
}
