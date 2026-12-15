import { NextResponse } from "next/server";
import { z } from "zod";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { getAuth } from "@/server/auth/guard";
import { assertCsrf } from "@/server/auth/cookies";
import { finishAuthentication } from "@/server/auth/webauthn";
import { markStepUp } from "@/server/auth/sessions";
import { STEP_UP_TTL_MS } from "@/domain/auth";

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
    const { userId } = await finishAuthentication(
      parsed.data.challengeId,
      parsed.data.response as AuthenticationResponseJSON,
    );
    if (userId !== auth.user.id) {
      return NextResponse.json({ error: "Passkey does not match this session" }, { status: 401 });
    }
    await markStepUp(auth.session.id, STEP_UP_TTL_MS, "PASSKEY");
    return NextResponse.json({
      ok: true,
      method: "PASSKEY",
      stepUpUntil: new Date(Date.now() + STEP_UP_TTL_MS).toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Step-up failed" },
      { status: 401 },
    );
  }
}
