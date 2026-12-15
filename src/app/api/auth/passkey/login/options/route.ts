import { NextResponse } from "next/server";
import { z } from "zod";
import { startAuthentication } from "@/server/auth/webauthn";
import { assertOrigin, clientIp } from "@/server/auth/http";
import { rateLimit } from "@/server/auth/rateLimit";

const schema = z.object({ phone: z.string().min(6).max(24) });

export async function POST(request: Request) {
  if (!assertOrigin(request)) {
    return NextResponse.json({ error: "invalid origin" }, { status: 403 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "enter a phone number" }, { status: 400 });

  const limit = await rateLimit(`passkey:${parsed.data.phone}:${clientIp(request)}`, 10, 15 * 60_000);
  if (!limit.ok) {
    return NextResponse.json({ error: "too many tries · give it a minute" }, { status: 429 });
  }

  try {
    const result = await startAuthentication({ phone: parsed.data.phone });
    return NextResponse.json(result);
  } catch {
    // Same response whether the number exists or not.
    return NextResponse.json({ error: "no passkey for that number" }, { status: 404 });
  }
}
