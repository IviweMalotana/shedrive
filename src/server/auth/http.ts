import type { User } from "@/domain/types";

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "local";
}

export function assertOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const normalised = origin.replace(/\/$/, "");
  const allowed = [
    process.env.WEBAUTHN_ORIGIN,
    process.env.APP_URL,
    "http://localhost:3000",
    "http://localhost:38080",
  ]
    .filter(Boolean)
    .map((value) => value!.replace(/\/$/, ""));

  if (allowed.includes(normalised)) return true;

  if (process.env.NODE_ENV !== "production") {
    try {
      const url = new URL(normalised);
      if (
        (url.hostname === "localhost" || url.hostname === "127.0.0.1") &&
        (url.protocol === "http:" || url.protocol === "https:")
      ) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

export function publicUser(user: User) {
  return {
    id: user.id,
    displayName: user.displayName,
    phoneLast4: user.phone.slice(-4),
    role: user.role,
    trustTier: user.trustTier,
    identityVerified: Boolean(user.identityVerifiedAt),
    genderVerified: Boolean(user.genderVerifiedAt),
  };
}
