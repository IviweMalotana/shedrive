import { cookies } from "next/headers";
import { getDb } from "@/server/db";
import type { User } from "@/domain/types";

/**
 * Demo-only session. There is no auth yet.
 *
 * In production: passkeys or phone OTP, httpOnly session cookie, CSRF token,
 * device binding, and step-up auth for money-adjacent actions.
 */
export async function getSessionUser(): Promise<User> {
  const store = await cookies();
  const id = store.get("demo_user")?.value;
  const db = getDb();
  return (
    db.users.find((u) => u.id === id) ??
    db.users.find((u) => u.id === "usr_thandi") ??
    db.users[0]!
  );
}

export async function getSessionUserId(): Promise<string> {
  return (await getSessionUser()).id;
}
