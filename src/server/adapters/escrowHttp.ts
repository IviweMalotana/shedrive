import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type {
  AttorneyEscrowAdapter,
  EscrowMatter,
  OpenMatterInput,
} from "@/domain/integrations";
import { getJson, postJson } from "./http";

/**
 * Contract adapter for a law firm's matter-management system.
 *
 * No firm integration is live. The request/response shape below is the
 * contract we will agree with the firm (or their system vendor). Confirmed
 * against a local conformance server; see docs/integrations.md.
 */

const matterSchema = z.object({
  matterId: z.string(),
  status: z.enum([
    "MATTER_OPENED",
    "AWAITING_FUNDS",
    "FUNDS_IN_TRUST",
    "RELEASE_INSTRUCTED",
    "RELEASED",
    "REFUNDED",
    "ON_HOLD",
  ]),
  attorneyFirm: z.string().optional(),
  lpcNumber: z.string().optional(),
  trustAccountRef: z.string().optional(),
  conditions: z.array(z.string()).optional(),
  createdAt: z.string().optional(),
  fundsReceivedAt: z.string().optional(),
  releasedAt: z.string().optional(),
});

function mapMatter(body: unknown, fallbackId: string): EscrowMatter {
  const parsed = matterSchema.parse(body);
  return {
    matterId: parsed.matterId ?? fallbackId,
    dealId: "",
    attorneyFirm: parsed.attorneyFirm ?? "Unknown firm",
    lpcNumber: parsed.lpcNumber ?? "",
    trustAccountRef: parsed.trustAccountRef ?? "",
    status: parsed.status,
    conditions: parsed.conditions ?? [],
    createdAt: parsed.createdAt ?? new Date().toISOString(),
    fundsReceivedAt: parsed.fundsReceivedAt,
    releasedAt: parsed.releasedAt,
  };
}

export interface HttpEscrowOptions {
  baseUrl: string;
  apiKey: string;
  timeoutMs?: number;
}

export class HttpAttorneyEscrow implements AttorneyEscrowAdapter {
  readonly name = "http-attorney-escrow";
  private readonly baseUrl: string;

  constructor(private readonly options: HttpEscrowOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, "");
  }

  private headers() {
    return { authorization: `Bearer ${this.options.apiKey}` };
  }

  async openMatter(input: OpenMatterInput): Promise<EscrowMatter> {
    const body = await postJson<unknown>(
      `${this.baseUrl}/matters`,
      input,
      { headers: this.headers(), timeoutMs: this.options.timeoutMs ?? 20_000, retries: 1 },
    );
    return { ...mapMatter(body, "unknown"), dealId: input.dealId };
  }

  async confirmFunds(matterId: string): Promise<EscrowMatter> {
    const body = await postJson<unknown>(
      `${this.baseUrl}/matters/${encodeURIComponent(matterId)}/funds`,
      {},
      { headers: this.headers(), timeoutMs: this.options.timeoutMs ?? 20_000 },
    );
    return mapMatter(body, matterId);
  }

  async instructRelease(matterId: string, beneficiaryRef: string): Promise<EscrowMatter> {
    const body = await postJson<unknown>(
      `${this.baseUrl}/matters/${encodeURIComponent(matterId)}/release`,
      { beneficiaryRef },
      { headers: this.headers(), timeoutMs: this.options.timeoutMs ?? 20_000 },
    );
    return mapMatter(body, matterId);
  }

  async refund(matterId: string): Promise<EscrowMatter> {
    const body = await postJson<unknown>(
      `${this.baseUrl}/matters/${encodeURIComponent(matterId)}/refund`,
      {},
      { headers: this.headers(), timeoutMs: this.options.timeoutMs ?? 20_000 },
    );
    return mapMatter(body, matterId);
  }

  async getMatter(matterId: string): Promise<EscrowMatter | null> {
    try {
      const body = await getJson<unknown>(
        `${this.baseUrl}/matters/${encodeURIComponent(matterId)}`,
        { headers: this.headers(), timeoutMs: this.options.timeoutMs ?? 15_000 },
      );
      return mapMatter(body, matterId);
    } catch {
      return null;
    }
  }
}

/** HMAC-SHA256 hex over the raw request body. */
export function escrowWebhookSignature(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function verifyEscrowWebhook(
  rawBody: string,
  signature: string,
  secret: string,
): boolean {
  const expected = Buffer.from(escrowWebhookSignature(rawBody, secret));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
