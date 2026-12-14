import type {
  AttorneyEscrowAdapter,
  EscrowMatter,
  OpenMatterInput,
} from "@/domain/integrations";

/**
 * In-memory attorney trust adapter for development. Never holds real money.
 */
export class MockAttorneyEscrow implements AttorneyEscrowAdapter {
  readonly name = "mock-attorney-escrow";
  private matters = new Map<string, EscrowMatter>();

  async openMatter(input: OpenMatterInput): Promise<EscrowMatter> {
    const matter: EscrowMatter = {
      matterId: `TRUST-${new Date().getFullYear()}-${String(this.matters.size + 1).padStart(4, "0")}`,
      dealId: input.dealId,
      attorneyFirm: process.env.ATTORNEY_FIRM_NAME ?? "Mokoena & Partners Attorneys",
      lpcNumber: process.env.ATTORNEY_LPC_NUMBER ?? "LPC-2024-01873",
      trustAccountRef: process.env.ATTORNEY_TRUST_ACCOUNT_REF ?? "TRUST-ACC-6204-8817",
      status: "AWAITING_FUNDS",
      conditions: [
        "Cleared funds received into the firm's trust account",
        "Sale agreement signed by both parties",
        "Roadworthy certificate and inspection report on file",
        "Change of ownership lodged with the licensing authority",
        "Handover confirmed by buyer and seller",
        "7-day dispute window elapsed",
      ],
      createdAt: new Date().toISOString(),
    };
    this.matters.set(matter.matterId, matter);
    return matter;
  }

  async confirmFunds(matterId: string): Promise<EscrowMatter> {
    return this.patch(matterId, {
      status: "FUNDS_IN_TRUST",
      fundsReceivedAt: new Date().toISOString(),
    });
  }

  async instructRelease(matterId: string, _beneficiaryRef: string): Promise<EscrowMatter> {
    const instructed = await this.patch(matterId, { status: "RELEASE_INSTRUCTED" });
    return this.patch(instructed.matterId, {
      status: "RELEASED",
      releasedAt: new Date().toISOString(),
    });
  }

  async refund(matterId: string): Promise<EscrowMatter> {
    return this.patch(matterId, { status: "REFUNDED" });
  }

  async getMatter(matterId: string): Promise<EscrowMatter | null> {
    return this.matters.get(matterId) ?? null;
  }

  private async patch(matterId: string, patch: Partial<EscrowMatter>): Promise<EscrowMatter> {
    const existing = this.matters.get(matterId);
    if (!existing) throw new Error(`Unknown escrow matter ${matterId}`);
    const next = { ...existing, ...patch };
    this.matters.set(matterId, next);
    return next;
  }
}
