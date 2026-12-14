import { NextResponse } from "next/server";
import { getRepo } from "@/server/repo";
import { recordAudit } from "@/server/repo/audit";
import { verifyEscrowWebhook } from "@/server/adapters/escrowHttp";
import type { EscrowStatus } from "@/domain/types";

const STATUS_BY_EVENT: Record<string, EscrowStatus> = {
  "matter.opened": "MATTER_OPENED",
  "funds.received": "FUNDS_IN_TRUST",
  "funds.released": "RELEASED",
  "funds.refunded": "REFUNDED",
  "dispute.opened": "ON_HOLD",
};

export async function POST(request: Request) {
  const secret = process.env.ESCROW_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const raw = await request.text();
  const signature = request.headers.get("x-escrow-signature") ?? "";
  if (!verifyEscrowWebhook(raw, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: { type?: string; matterId?: string; dealId?: string; note?: string };
  try {
    payload = JSON.parse(raw) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const status = payload.type ? STATUS_BY_EVENT[payload.type] : undefined;
  if (!payload.matterId || !status) {
    return NextResponse.json({ error: "Unknown event" }, { status: 400 });
  }

  const repo = await getRepo();
  const now = new Date().toISOString();

  const updated = await repo.transaction(async (tx) => {
    const db = await tx.loadAll();
    const deal = db.deals.find(
      (d) => d.escrowMatterId === payload.matterId || d.id === payload.dealId,
    );
    if (!deal) return null;

    const patch: Record<string, unknown> = { escrowStatus: status };
    if (status === "FUNDS_IN_TRUST") patch.fundsSecuredAt = now;
    if (status === "RELEASED") patch.releasedAt = now;
    await tx.update("deals", deal.id, patch);

    await recordAudit(
      tx,
      {
        actorId: "ESCROW_WEBHOOK",
        actorRole: "ATTORNEY",
        action: `ESCROW_${payload.type!.toUpperCase().replace(/[^A-Z]/g, "_")}`,
        entityType: "DEAL",
        entityId: deal.id,
        metadata: { matterId: payload.matterId, status, note: payload.note },
      },
      now,
    );

    return deal.id;
  });

  if (!updated) return NextResponse.json({ error: "Unknown matter" }, { status: 404 });
  return NextResponse.json({ ok: true, dealId: updated, status });
}
