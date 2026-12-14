import { NextResponse } from "next/server";
import { getAuth } from "@/server/auth/guard";
import { isStepUp } from "@/server/auth/sessions";
import { publicUser } from "@/server/auth/http";

export async function GET() {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({
    user: publicUser(auth.user),
    stepUpUntil: auth.session.stepUpUntil ?? null,
    stepUpActive: isStepUp(auth.session),
  });
}
