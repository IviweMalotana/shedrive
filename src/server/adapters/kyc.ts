import type { KycOutcome, KycProvider, KycRequest } from "@/domain/integrations";

/**
 * Deterministic mock for local development and tests.
 *
 * Rule of thumb for seed data:
 *   ID ending 0000  -> FAILED
 *   ID ending 9999  -> MANUAL_REVIEW
 *   everything else -> VERIFIED
 *
 * The sex field is read from digits 7-10 of a South African ID number
 * (0000-4999 female, 5000-9999 male). This is a data point, not the whole
 * membership check.
 */
export class MockKycProvider implements KycProvider {
  readonly name = "mock-kyc";

  async verify(request: KycRequest): Promise<KycOutcome> {
    const digits = request.idNumber.replace(/\D/g, "");
    const now = new Date().toISOString();

    if (digits.length !== 13) {
      return {
        decision: "FAILED",
        provider: this.name,
        reference: `kyc_${Date.now()}`,
        livenessScore: 0,
        nameMatch: false,
        idSex: "UNKNOWN",
        reasons: ["ID number is not 13 digits"],
        completedAt: now,
      };
    }

    const sexValue = Number(digits.slice(6, 10));
    const idSex = sexValue < 5000 ? "F" : "M";
    const suffix = digits.slice(-4);
    const decision =
      suffix === "0000" ? "FAILED" : suffix === "9999" ? "MANUAL_REVIEW" : "VERIFIED";

    return {
      decision,
      provider: this.name,
      reference: `kyc_${digits.slice(-6)}`,
      livenessScore: decision === "FAILED" ? 0.12 : 0.97,
      nameMatch: decision !== "FAILED",
      idSex,
      reasons:
        decision === "VERIFIED"
          ? ["Liveness passed", "ID and selfie match"]
          : decision === "MANUAL_REVIEW"
            ? ["Low-confidence match, queued for a human"]
            : ["Liveness failed"],
      completedAt: now,
    };
  }
}

let instance: KycProvider | null = null;

export function kycProvider(): KycProvider {
  if (!instance) {
    // Swap for Smile ID / ThisIsMe / Yoti / SEON in production.
    instance = new MockKycProvider();
  }
  return instance;
}
