import { getRepo } from "@/server/repo";
import type { AuthMethod, Session } from "@/domain/auth";
import { SESSION_TTL_MS } from "@/domain/auth";
import type { User } from "@/domain/types";
import { randomToken, sha256Hex } from "./crypto";

export interface CreatedSession {
  token: string;
  csrf: string;
  session: Session;
}

export interface AuthContext {
  session: Session;
  user: User;
}

export async function createSession(
  userId: string,
  method: AuthMethod,
  meta: { ip?: string; userAgent?: string } = {},
): Promise<CreatedSession> {
  const repo = await getRepo();
  const token = randomToken();
  const now = new Date();
  const session: Session = {
    id: sha256Hex(token),
    userId,
    method,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS).toISOString(),
    lastSeenAt: now.toISOString(),
    ipHash: meta.ip ? sha256Hex(meta.ip) : undefined,
    userAgentHash: meta.userAgent ? sha256Hex(meta.userAgent) : undefined,
  };
  await repo.insert("sessions", session);
  return { token, csrf: randomToken(24), session };
}

export async function getSessionWithUser(token: string): Promise<AuthContext | null> {
  const repo = await getRepo();
  const db = await repo.loadAll();
  const id = sha256Hex(token);
  const session = db.sessions.find(
    (s) => s.id === id && !s.revokedAt && Date.parse(s.expiresAt) > Date.now(),
  );
  if (!session) return null;
  const user = db.users.find((u) => u.id === session.userId);
  if (!user || user.status !== "ACTIVE") return null;
  return { session, user };
}

export async function revokeSession(sessionId: string): Promise<void> {
  const repo = await getRepo();
  await repo.update("sessions", sessionId, { revokedAt: new Date().toISOString() });
}

export async function markStepUp(
  sessionId: string,
  ttlMs: number,
  method: "OTP" | "PASSKEY",
): Promise<void> {
  const repo = await getRepo();
  await repo.update("sessions", sessionId, {
    stepUpUntil: new Date(Date.now() + ttlMs).toISOString(),
    stepUpMethod: method,
  });
}

export async function userHasPasskey(userId: string): Promise<boolean> {
  const repo = await getRepo();
  const db = await repo.loadAll();
  return db.passkeyCredentials.some((credential) => credential.userId === userId);
}

/**
 * Admins and attorneys must use a passkey for step-up once they have enrolled
 * one; SMS alone is not enough for privileged money actions.
 */
export async function requiredStepUpFor(user: {
  id: string;
  role: string;
}): Promise<"ANY" | "PASSKEY"> {
  if (user.role === "ADMIN" || user.role === "ATTORNEY") {
    return (await userHasPasskey(user.id)) ? "PASSKEY" : "ANY";
  }
  return "ANY";
}

export function isStepUp(session: Session, now = Date.now()): boolean {
  return Boolean(session.stepUpUntil && Date.parse(session.stepUpUntil) > now);
}

/** Housekeeping; call from a cron/automation, not on every request. */
export async function purgeExpiredAuth(now = Date.now()): Promise<{ sessions: number; challenges: number }> {
  const repo = await getRepo();
  const db = await repo.loadAll();
  let sessions = 0;
  let challenges = 0;
  for (const session of db.sessions) {
    if (Date.parse(session.expiresAt) <= now && !session.revokedAt) {
      await repo.update("sessions", session.id, { revokedAt: new Date(now).toISOString() });
      sessions++;
    }
  }
  for (const challenge of [...db.otpChallenges, ...db.webauthnChallenges]) {
    if (Date.parse(challenge.expiresAt) <= now && !("consumedAt" in challenge && challenge.consumedAt)) {
      challenges++;
    }
  }
  return { sessions, challenges };
}
