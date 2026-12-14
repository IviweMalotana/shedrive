import { NextResponse } from "next/server";
import { z } from "zod";
import { getRepo } from "@/server/repo";
import { recordAudit } from "@/server/repo/audit";
import { getSessionUser } from "@/server/session";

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

  const user = await getSessionUser();
  if (user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const repo = await getRepo();
  const db = await repo.loadAll();
  const risk = db.riskAssessments.find((r) => r.id === id);
  if (!risk) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const now = new Date().toISOString();
  const before = risk.decision;
  risk.decision = parsed.data.decision;
  risk.decidedBy = user.id;
  risk.reviewNote = parsed.data.note;
  await repo.update("riskAssessments", risk.id, risk as unknown as Record<string, unknown>);

  if (parsed.data.decision === "ALLOW") {
    const listing = db.listings.find((l) => l.id === risk.subjectId);
    if (listing && listing.status === "PENDING_REVIEW") {
      listing.status = "LIVE";
      listing.publishedAt = now;
      await repo.update("listings", listing.id, listing as unknown as Record<string, unknown>);
    }
  }

  await recordAudit(
    repo,
    {
      actorId: user.id,
      actorRole: "ADMIN",
      action: "RISK_REVIEW_DECISION",
      entityType: "RISK_ASSESSMENT",
      entityId: risk.id,
      metadata: { before, after: parsed.data.decision, note: parsed.data.note },
    },
    now,
  );

  return NextResponse.json({ ok: true, risk });
}
