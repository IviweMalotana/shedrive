import { NextResponse } from "next/server";
import { z } from "zod";
import { RateLimitError, requestOtp } from "@/server/auth/otp";
import { assertOrigin, clientIp } from "@/server/auth/http";

const schema = z.object({
  phone: z.string().min(6).max(24),
});

export async function POST(request: Request) {
  if (!assertOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid phone number" }, { status: 400 });
  }

  try {
    const result = await requestOtp({
      phone: parsed.data.phone,
      purpose: "LOGIN",
      ip: clientIp(request),
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof RateLimitError) {
      return NextResponse.json(
        { error: "Too many requests. Try again later." },
        { status: 429, headers: { "retry-after": String(Math.ceil(error.retryAfterMs / 1000)) } },
      );
    }
    if (error instanceof Error && error.message.includes("must be set")) {
      console.error("auth configuration error", error.message);
      return NextResponse.json({ error: "Sign-in is unavailable" }, { status: 500 });
    }
    return NextResponse.json({ error: "Enter a valid phone number" }, { status: 400 });
  }
}
