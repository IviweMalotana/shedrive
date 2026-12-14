import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/server/session";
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
    return NextResponse.json({ error: "Invalid transition" }, { status: 400 });
  }

  const user = await getSessionUser();
  const { result, deal } = await advanceDeal(
    id,
    parsed.data.to,
    user.id,
    roleFor(user.role),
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
