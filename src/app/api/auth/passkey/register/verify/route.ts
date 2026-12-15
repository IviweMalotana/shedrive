import { NextResponse } from "next/server";
import { z } from "zod";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { getAuth } from "@/server/auth/guard";
import { assertCsrf } from "@/server/auth/cookies";
import { finishRegistration } from "@/server/auth/webauthn";

const schema = z.object({
  challengeId: z.string().min(3).max(80),
  response: z.any(),
});

export async function POST(request: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  if (!assertCsrf(request)) {
    return NextResponse.json({ error: "security check failed · refresh + try again" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "that request didn't work" }, { status: 400 });

  try {
    const credential = await finishRegistration(
      auth.user,
      parsed.data.challengeId,
      parsed.data.response as RegistrationResponseJSON,
    );
    return NextResponse.json({ ok: true, credentialId: credential.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Registration failed" },
      { status: 400 },
    );
  }
}
