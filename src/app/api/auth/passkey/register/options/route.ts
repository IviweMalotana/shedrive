import { NextResponse } from "next/server";
import { getAuth } from "@/server/auth/guard";
import { assertCsrf } from "@/server/auth/cookies";
import { startRegistration } from "@/server/auth/webauthn";

export async function POST(request: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (!assertCsrf(request)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }

  const result = await startRegistration(auth.user);
  return NextResponse.json(result);
}
