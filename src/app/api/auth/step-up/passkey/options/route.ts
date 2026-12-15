import { NextResponse } from "next/server";
import { getAuth } from "@/server/auth/guard";
import { assertCsrf } from "@/server/auth/cookies";
import { startAuthentication } from "@/server/auth/webauthn";

export async function POST(request: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  if (!assertCsrf(request)) {
    return NextResponse.json({ error: "security check failed · refresh + try again" }, { status: 403 });
  }

  try {
    const result = await startAuthentication({ phone: auth.user.phone });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No passkey available" },
      { status: 400 },
    );
  }
}
