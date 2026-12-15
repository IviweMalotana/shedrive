import { NextResponse } from "next/server";
import { z } from "zod";
import { getRepo } from "@/server/repo";
import { recordAudit } from "@/server/repo/audit";
import { getAuth } from "@/server/auth/guard";
import { assertCsrf } from "@/server/auth/cookies";
import { requiredStepUpFor } from "@/server/auth/sessions";
import { stepUpSatisfies } from "@/domain/auth";

const schema = z.object({
  decision: z.enum(["ALLOW", "REVIEW", "BLOCK"]),
  note: z.string().min(5).max(1000),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid decision" }, { status: 400 });
  }

  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  if (auth.user.role !== "ADMIN") {
    return NextResponse.json({ error: "not allowed" }, { status: 403 });
  }
  if (!assertCsrf(request)) {
    return NextResponse.json({ error: "security check failed · refresh + try again" }, { status: 403 });
  }
  const required = await requiredStepUpFor(auth.user);
  if (!stepUpSatisfies(auth.session, required)) {
    return NextResponse.json(
      {
        code: "STEP_UP_REQUIRED",
        required,
        error:
          required === "PASSKEY"
            ? "confirm with your passkey before reviewing this"
            : "confirm it's you before reviewing this",
      },
      { status: 403 },
    );
  }
  const user = auth.user;

  const repo = await getRepo();
  const risk = await repo.transaction(async (tx) => {
    const db = await tx.loadAll();
    const found = db.riskAssessments.find((r) => r.id === id);
    if (!found) return null;

    const now = new Date().toISOString();
    const before = found.decision;
    found.decision = parsed.data.decision;
    found.decidedBy = user.id;
    found.reviewNote = parsed.data.note;
    await tx.update(
      "riskAssessments",
      found.id,
      found as unknown as Record<string, unknown>,
    );

    if (parsed.data.decision === "ALLOW") {
      const listing = db.listings.find((l) => l.id === found.subjectId);
      if (listing && listing.status === "PENDING_REVIEW") {
        listing.status = "LIVE";
        listing.publishedAt = now;
        await tx.update(
          "listings",
          listing.id,
          listing as unknown as Record<string, unknown>,
        );
      }
    }

    await recordAudit(
      tx,
      {
        actorId: user.id,
        actorRole: "ADMIN",
        action: "RISK_REVIEW_DECISION",
        entityType: "RISK_ASSESSMENT",
        entityId: found.id,
        metadata: { before, after: parsed.data.decision, note: parsed.data.note },
      },
      now,
    );

    return found;
  });

  if (!risk) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true, risk });
}
