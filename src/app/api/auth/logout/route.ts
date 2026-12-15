import { NextResponse } from "next/server";
import { assertCsrf, clearSessionCookies, readCookie, SESSION_COOKIE } from "@/server/auth/cookies";
import { revokeSession } from "@/server/auth/sessions";
import { sha256Hex } from "@/server/auth/crypto";

export async function POST(request: Request) {
  if (!assertCsrf(request)) {
    return NextResponse.json({ error: "security check failed · refresh + try again" }, { status: 403 });
  }
  const token = readCookie(request, SESSION_COOKIE);
  if (token) {
    await revokeSession(sha256Hex(token));
  }
  const response = NextResponse.json({ ok: true });
  clearSessionCookies(response);
  return response;
}
