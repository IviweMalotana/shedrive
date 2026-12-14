import type { User } from "@/domain/types";
import { getAuth } from "./auth/guard";

/**
 * Read-only current user helper for server components.
 * Returns null when there is no valid session; callers that need a user should
 * use `requireUser()` from `@/server/auth/guard`.
 */
export async function getSessionUser(): Promise<User | null> {
  const auth = await getAuth();
  return auth?.user ?? null;
}
