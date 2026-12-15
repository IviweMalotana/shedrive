import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuth } from "@/server/auth/guard";
import { assertCsrf } from "@/server/auth/cookies";
import { RateLimitError, requestOtp } from "@/server/auth/otp";
import { clientIp } from "@/server/auth/http";

const schema = z.object({}).optional();

export async function POST(request: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  if (!assertCsrf(request)) {
    return NextResponse.json({ error: "security check failed · refresh + try again" }, { status: 403 });
  }
  schema.parse(await request.json().catch(() => ({})));

  try {
    const result = await requestOtp({
      phone: auth.user.phone,
      purpose: "STEP_UP",
      ip: clientIp(request),
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof RateLimitError) {
      return NextResponse.json(
        { error: "too many tries · give it a minute" },
        { status: 429, headers: { "retry-after": String(Math.ceil(error.retryAfterMs / 1000)) } },
      );
    }
    return NextResponse.json({ error: "couldn't send a code" }, { status: 400 });
  }
}
