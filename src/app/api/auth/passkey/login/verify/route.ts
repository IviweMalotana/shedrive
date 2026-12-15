import { NextResponse } from "next/server";
import { z } from "zod";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { finishAuthentication } from "@/server/auth/webauthn";
import { createSession } from "@/server/auth/sessions";
import { setSessionCookies } from "@/server/auth/cookies";
import { assertOrigin, clientIp, publicUser } from "@/server/auth/http";
import { getRepo } from "@/server/repo";

const schema = z.object({
  challengeId: z.string().min(3).max(80),
  response: z.any(),
});

export async function POST(request: Request) {
  if (!assertOrigin(request)) {
    return NextResponse.json({ error: "invalid origin" }, { status: 403 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "that request didn't work" }, { status: 400 });

  try {
    const { userId } = await finishAuthentication(
      parsed.data.challengeId,
      parsed.data.response as AuthenticationResponseJSON,
    );
    const repo = await getRepo();
    const db = await repo.loadAll();
    const user = db.users.find((u) => u.id === userId && u.status === "ACTIVE");
    if (!user) return NextResponse.json({ error: "sign-in didn't work" }, { status: 401 });

    const created = await createSession(user.id, "PASSKEY", {
      ip: clientIp(request),
      userAgent: request.headers.get("user-agent") ?? undefined,
    });
    const response = NextResponse.json({ ok: true, user: publicUser(user) });
    setSessionCookies(response, created.token, created.csrf);
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "sign-in didn't work" },
      { status: 401 },
    );
  }
}
