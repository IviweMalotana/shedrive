import type {
  FinanceApplication,
  FinancePartner,
} from "@/domain/integrations";

/**
 * Mock bank / finance-house adapter.
 *
 * The platform is an introducer. The bank does affordability, KYC and the
 * actual lending. We only relay the application and the decision.
 */
export class MockFinancePartner implements FinancePartner {
  readonly id = "bank-mock";
  readonly name = "Demo Bank Vehicle Finance";
  private applications = new Map<string, FinanceApplication>();

  async submit(dealId: string, buyerId: string, amountCents: number): Promise<FinanceApplication> {
    const application: FinanceApplication = {
      applicationId: `FIN-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      dealId,
      partnerId: this.id,
      buyerId,
      amountCents,
      termMonths: 60,
      status: "REFERRED",
      reasons: ["Submitted to partner for affordability assessment"],
      submittedAt: new Date().toISOString(),
    };
    this.applications.set(application.applicationId, application);
    return application;
  }

  async decision(applicationId: string): Promise<FinanceApplication> {
    const app = this.applications.get(applicationId);
    if (!app) throw new Error(`Unknown application ${applicationId}`);
    // Demo rule: above R800k is declined. Never a real credit rule.
    const approved = app.amountCents <= 80_000_000;
    const next: FinanceApplication = {
      ...app,
      status: approved ? "APPROVED" : "DECLINED",
      approvedCents: approved ? Math.round(app.amountCents * 0.9) : undefined,
      monthlyInstalmentCents: approved ? Math.round((app.amountCents * 1.18) / 60) : undefined,
      reasons: approved
        ? ["Approved subject to bank conditions and FICA verification"]
        : ["Declined by partner credit policy"],
      decidedAt: new Date().toISOString(),
    };
    this.applications.set(applicationId, next);
    return next;
  }

  async instructPayout(applicationId: string): Promise<FinanceApplication> {
    const app = this.applications.get(applicationId);
    if (!app) throw new Error(`Unknown application ${applicationId}`);
    const next: FinanceApplication = {
      ...app,
      reasons: [...app.reasons, "Payout instructed: settle existing finance, pay balance to seller"],
    };
    this.applications.set(applicationId, next);
    return next;
  }
}

let instance: FinancePartner | null = null;

export function financePartner(): FinancePartner {
  if (!instance) instance = new MockFinancePartner();
  return instance;
}
