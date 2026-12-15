import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyOtp } from "@/server/auth/otp";
import { createSession } from "@/server/auth/sessions";
import { setSessionCookies } from "@/server/auth/cookies";
import { assertOrigin, clientIp, publicUser } from "@/server/auth/http";
import { getRepo } from "@/server/repo";

const schema = z.object({
  challengeId: z.string().min(3).max(80),
  code: z.string().regex(/^\d{6}$/),
});

export async function POST(request: Request) {
  if (!assertOrigin(request)) {
    return NextResponse.json({ error: "invalid origin" }, { status: 403 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "that code didn't work" }, { status: 400 });
  }

  const result = await verifyOtp({ ...parsed.data, purpose: "LOGIN" });
  if (!result.ok) {
    const status =
      result.reason === "too_many" ? 429 : result.reason === "expired" ? 410 : 401;
    return NextResponse.json({ error: "that code is invalid or expired" }, { status });
  }
  if (!result.userId) {
    // Do not reveal whether the phone number belongs to an account.
    return NextResponse.json({ error: "that code is invalid or expired" }, { status: 401 });
  }

  const repo = await getRepo();
  const db = await repo.loadAll();
  const user = db.users.find((u) => u.id === result.userId);
  if (!user || user.status !== "ACTIVE") {
    return NextResponse.json({ error: "that code is invalid or expired" }, { status: 401 });
  }

  const created = await createSession(user.id, "OTP", {
    ip: clientIp(request),
    userAgent: request.headers.get("user-agent") ?? undefined,
  });

  const response = NextResponse.json({ ok: true, user: publicUser(user) });
  setSessionCookies(response, created.token, created.csrf);
  return response;
}
