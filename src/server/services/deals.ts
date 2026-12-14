import { getRepo } from "@/server/repo";
import { recordAudit } from "@/server/repo/audit";
import type { Db } from "@/server/repo/types";
import { checkGate, GATE_LABELS, type GateContext, type GateResult } from "@/domain/gates";
import { transition, type TransitionResult } from "@/domain/deal";
import type { Deal, DealState } from "@/domain/types";

export type ActorRole = "BUYER" | "SELLER" | "ADMIN" | "ATTORNEY" | "SYSTEM";

const FUNDED_STATES: DealState[] = [
  "FUNDS_SECURED",
  "TRANSFER_LODGED",
  "HANDOVER_CONFIRMED",
  "FUNDS_RELEASED",
];

export function isFunded(state: DealState): boolean {
  return FUNDED_STATES.includes(state);
}

export function buildGateContext(deal: Deal, db: Db): GateContext {
  const listing = db.listings.find((l) => l.id === deal.listingId);
  const vehicle = listing ? db.vehicles.find((v) => v.id === listing.vehicleId) : undefined;
  const buyer = db.users.find((u) => u.id === deal.buyerId);
  const seller = db.users.find((u) => u.id === deal.sellerId);
  const buyerBank = db.bankAccounts.find((b) => b.userId === deal.buyerId);
  const sellerBank = db.bankAccounts.find((b) => b.userId === deal.sellerId);
  const escrow = deal.escrowMatterId
    ? db.escrowMatters.find((m) => m.matterId === deal.escrowMatterId)
    : undefined;
  const dispute = db.disputes.find(
    (d) => d.dealId === deal.id && (d.status === "OPEN" || d.status === "UNDER_REVIEW"),
  );
  const risk = db.riskAssessments.find((r) => r.subjectId === deal.listingId);

  const fundsSecured =
    Boolean(
      escrow &&
        (escrow.status === "FUNDS_IN_TRUST" ||
          escrow.status === "RELEASE_INSTRUCTED" ||
          escrow.status === "RELEASED"),
    ) || (deal.paymentRoute === "BANK_FINANCE" && Boolean(deal.financeApprovedCents));

  const handoverMs = deal.handoverAt ? Date.now() - Date.parse(deal.handoverAt) : 0;

  return {
    user: {
      identityVerified: Boolean(buyer?.identityVerifiedAt) && Boolean(seller?.identityVerifiedAt),
      genderVerified: Boolean(buyer?.genderVerifiedAt) && Boolean(seller?.genderVerifiedAt),
      bankVerified:
        buyerBank?.verificationStatus === "VERIFIED" &&
        sellerBank?.verificationStatus === "VERIFIED",
      sanctionsClear: Boolean(buyer?.sanctionsClearAt) && Boolean(seller?.sanctionsClearAt),
      status:
        buyer?.status === "SUSPENDED" || seller?.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
    },
    vehicle: vehicle
      ? {
          historyChecked: Boolean(vehicle.history),
          vinMatch: vehicle.history.vinMatch,
          engineNumberMatch: vehicle.history.engineNumberMatch,
          stolen: vehicle.history.stolen,
          writeOff: vehicle.history.writeOff,
          encumbrance: vehicle.history.encumbrance,
          settlementLetterVerified: vehicle.settlementLetterVerified,
          inspectionPassed: Boolean(vehicle.inspection?.roadworthy),
          roadworthy: Boolean(vehicle.inspection?.roadworthy),
        }
      : undefined,
    deal: {
      agreementSigned: Boolean(deal.agreementDocumentId),
      fundsSecured,
      transferLodged: Boolean(deal.transferRef),
      handoverConfirmed: Boolean(deal.handoverAt),
      disputeOpen: Boolean(dispute),
      disputeWindowElapsed: Boolean(deal.handoverAt) && handoverMs > 7 * 86_400_000,
    },
    risk: risk ? { decision: risk.decision, band: risk.band } : undefined,
  };
}

export async function gateStatusFor(
  deal: Deal,
  gate: Parameters<typeof checkGate>[0],
): Promise<GateResult> {
  const db = await (await getRepo()).loadAll();
  return checkGate(gate, buildGateContext(deal, db));
}

export async function advanceDeal(
  dealId: string,
  to: DealState,
  actorId: string,
  actorRole: ActorRole,
  note?: string,
): Promise<{ result: TransitionResult; deal?: Deal; gate?: GateResult }> {
  const repo = await getRepo();

  return repo.transaction(async (tx) => {
    const db = await tx.loadAll();
    const deal = db.deals.find((d) => d.id === dealId);
    if (!deal) {
      return {
        result: { ok: false, code: "UNKNOWN_STATE", message: `No deal ${dealId}` },
      };
    }

    const gateContext = buildGateContext(deal, db);
    const result = transition(deal.state, to, {
      paymentRoute: deal.paymentRoute,
      actorRole,
      gate: gateContext,
      funded: isFunded(deal.state),
    });

    if (!result.ok) return { result, deal };

    const now = new Date().toISOString();
    const from = deal.state;
    deal.state = to;
    deal.history.push({ at: now, from, to, actorId, actorRole, note });

    if (to === "FUNDS_SECURED") {
      deal.fundsSecuredAt = now;
      if (deal.escrowMatterId) deal.escrowStatus = "FUNDS_IN_TRUST";
    }
    if (to === "HANDOVER_CONFIRMED") {
      deal.handoverAt = now;
    }
    if (to === "FUNDS_RELEASED") {
      deal.releasedAt = now;
      if (deal.escrowMatterId) deal.escrowStatus = "RELEASED";
    }
    if (to === "TRANSFER_LODGED" && !deal.transferRef) {
      deal.transferRef = `NATIS-${Date.now().toString(36).toUpperCase()}`;
    }

    await tx.update("deals", deal.id, deal as unknown as Record<string, unknown>);

    await recordAudit(
      tx,
      {
        actorId,
        actorRole,
        action: `DEAL_${to}`,
        entityType: "DEAL",
        entityId: deal.id,
        metadata: { from, to, note },
      },
      now,
    );

    return { result, deal, gate: undefined };
  });
}

export function gateLabel(gate: Parameters<typeof checkGate>[0]): string {
  return GATE_LABELS[gate];
}
