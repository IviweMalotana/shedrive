import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Session } from "@/domain/auth";
import type { User } from "@/domain/types";
import { SESSION_COOKIE } from "./cookies";
import { getSessionWithUser } from "./sessions";

export interface AuthContext {
  session: Session;
  user: User;
}

/** Read-only. Safe in server components and route handlers. */
export async function getAuth(): Promise<AuthContext | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return getSessionWithUser(token);
}

export async function requireUser(nextPath?: string): Promise<AuthContext> {
  const auth = await getAuth();
  if (!auth) {
    const next = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/login${next}`);
  }
  return auth;
}

export async function requireAdmin(nextPath?: string): Promise<AuthContext> {
  const auth = await requireUser(nextPath);
  if (auth.user.role !== "ADMIN") redirect("/");
  return auth;
}
