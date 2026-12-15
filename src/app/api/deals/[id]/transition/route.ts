import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuth } from "@/server/auth/guard";
import { assertCsrf } from "@/server/auth/cookies";
import { isStepUp, requiredStepUpFor } from "@/server/auth/sessions";import { stepUpSatisfies } from "@/domain/auth";
import { advanceDeal, type ActorRole } from "@/server/services/deals";
import { DEAL_STATES } from "@/domain/deal";
import type { DealState } from "@/domain/types";

const schema = z.object({
  to: z.enum(DEAL_STATES as [DealState, ...DealState[]]),
  note: z.string().max(500).optional(),
});

function roleFor(userRole: string): ActorRole {
  if (userRole === "ADMIN") return "ADMIN";
  if (userRole === "ATTORNEY") return "ATTORNEY";
  if (userRole === "BUYER" || userRole === "SELLER") return userRole;
  return "SYSTEM";
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "that move didn't work" }, { status: 400 });
  }

  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  if (!assertCsrf(request)) {
    return NextResponse.json({ error: "security check failed · refresh + try again" }, { status: 403 });
  }

  const needsStepUp = parsed.data.to === "FUNDS_RELEASED" || parsed.data.to === "REFUNDED";
  const required = await requiredStepUpFor(auth.user);
  if (needsStepUp && !stepUpSatisfies(auth.session, required)) {
    return NextResponse.json(
      {
        code: "STEP_UP_REQUIRED",
        required,
        error:
          required === "PASSKEY"
            ? "confirm with your passkey before moving money"
            : "confirm it's you before moving money",
      },
      { status: 403 },
    );
  }

  const { result, deal } = await advanceDeal(
    id,
    parsed.data.to,
    auth.user.id,
    roleFor(auth.user.role),
    parsed.data.note,
  );

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, message: result.message, missing: result.missing },
      { status: 409 },
    );
  }

  return NextResponse.json({ ok: true, state: deal?.state, history: deal?.history });
}
