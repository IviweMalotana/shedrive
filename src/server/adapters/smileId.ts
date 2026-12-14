import { createHmac, timingSafeEqual } from "node:crypto";
import type { KycOutcome, KycProvider, KycRequest } from "@/domain/integrations";
import { postJson } from "./http";

/**
 * Smile ID adapter (ID verification leg).
 *
 * Contract verified against a local conformance server. The live request shape
 * is the Smile ID v1 ID API; confirm field names and result codes against your
 * sandbox before production (see docs/integrations.md).
 *
 * Liveness/selfie: Smile ID's ID API verifies the ID number and the supplied
 * personal details. It does not by itself prove the person holding the phone is
 * the ID holder. Set SMILE_ID_LIVENESS_ATTESTED=true only when the selfie leg is
 * handled (SmartSelfie or Biometric KYC) and you are satisfied with it. Until
 * then, successful ID checks are routed to manual review rather than auto-
 * verified, so the women-only gate cannot be passed on an ID number alone.
 */

export interface SmileIdOptions {
  partnerId: string;
  apiKey: string;
  baseUrl?: string;
  successCode?: string;
  livenessAttested?: boolean;
  timeoutMs?: number;
}

interface SmileResponse {
  ResultCode?: string;
  ResultText?: string;
  result_code?: string;
  result_text?: string;
  PartnerParams?: { job_id?: string };
  job_id?: string;
}

const DEFAULT_BASE_URL = "https://api.smileidentity.com/v1";
const DEFAULT_SUCCESS_CODE = "0810";

export function smileSignature(apiKey: string, timestamp: string, partnerId: string): string {
  return createHmac("sha256", apiKey)
    .update(`${timestamp}${partnerId}sid_request`)
    .digest("base64");
}

export function verifySmileWebhook(
  payload: string,
  signature: string,
  timestamp: string,
  apiKey: string,
  partnerId: string,
): boolean {
  const expected = Buffer.from(smileSignature(apiKey, timestamp, partnerId));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

function sexFromSaId(idNumber: string): "F" | "M" | "UNKNOWN" {
  const digits = idNumber.replace(/\D/g, "");
  if (digits.length !== 13) return "UNKNOWN";
  return Number(digits.slice(6, 10)) < 5000 ? "F" : "M";
}

export class SmileIdProvider implements KycProvider {
  readonly name = "smile-id";
  private readonly baseUrl: string;
  private readonly successCode: string;
  private readonly livenessAttested: boolean;
  private readonly timeoutMs: number;

  constructor(private readonly options: SmileIdOptions) {
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, "");
    this.successCode = options.successCode ?? DEFAULT_SUCCESS_CODE;
    this.livenessAttested = options.livenessAttested ?? false;
    this.timeoutMs = options.timeoutMs ?? 20_000;
  }

  async verify(request: KycRequest): Promise<KycOutcome> {
    const timestamp = new Date().toISOString();
    const signature = smileSignature(this.options.apiKey, timestamp, this.options.partnerId);

    const payload = {
      partner_id: this.options.partnerId,
      signature,
      timestamp,
      source_sdk: "rest_api",
      source_sdk_version: "1.0.0",
      country: "ZA",
      id_type: "NATIONAL_ID",
      id_number: request.idNumber,
      first_name: request.firstName ?? "",
      last_name: request.lastName ?? "",
      dob: request.dateOfBirth ?? "",
      phone_number: request.phoneNumber ?? "",
      consent: true,
    };

    const response = await postJson<SmileResponse>(
      `${this.baseUrl}/id_verification`,
      payload,
      { timeoutMs: this.timeoutMs, retries: 1 },
    );

    const code = response.ResultCode ?? response.result_code ?? "";
    const text = response.ResultText ?? response.result_text ?? "No result text";
    const matched = code === this.successCode;

    const decision: KycOutcome["decision"] = matched
      ? this.livenessAttested
        ? "VERIFIED"
        : "MANUAL_REVIEW"
      : "FAILED";

    const reasons = [text];
    if (matched && !this.livenessAttested) {
      reasons.push("ID matched; selfie/liveness leg not attested, routed to manual review");
    }

    return {
      decision,
      provider: this.name,
      reference:
        response.PartnerParams?.job_id ?? response.job_id ?? `smile_${Date.now().toString(36)}`,
      livenessScore: this.livenessAttested && matched ? 1 : 0,
      nameMatch: matched,
      idSex: sexFromSaId(request.idNumber),
      reasons,
      completedAt: new Date().toISOString(),
    };
  }
}
