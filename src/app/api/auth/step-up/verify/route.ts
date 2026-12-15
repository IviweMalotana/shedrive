import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuth } from "@/server/auth/guard";
import { assertCsrf } from "@/server/auth/cookies";
import { verifyOtp } from "@/server/auth/otp";
import { markStepUp } from "@/server/auth/sessions";
import { STEP_UP_TTL_MS } from "@/domain/auth";
const schema = z.object({
  challengeId: z.string().min(3).max(80),
  code: z.string().regex(/^\d{6}$/),
});

export async function POST(request: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  if (!assertCsrf(request)) {
    return NextResponse.json({ error: "security check failed · refresh + try again" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "that code didn't work" }, { status: 400 });

  const result = await verifyOtp({ ...parsed.data, purpose: "STEP_UP" });
  if (!result.ok || result.userId !== auth.user.id) {
    return NextResponse.json({ error: "that code is invalid or expired" }, { status: 401 });
  }

  await markStepUp(auth.session.id, STEP_UP_TTL_MS, "OTP");
  return NextResponse.json({
    ok: true,
    stepUpUntil: new Date(Date.now() + STEP_UP_TTL_MS).toISOString(),
  });
}
