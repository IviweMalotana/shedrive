import { z } from "zod";
import type {
  VehicleDataProvider,
  VehicleLookupRequest,
  VehicleLookupResult,
} from "@/domain/integrations";
import { postJson } from "./http";

/**
 * Contract adapter for a licensed vehicle-data bureau.
 *
 * TransUnion Auto, Lightstone and CheckSure do not publish a public sandbox;
 * access is contractual. This adapter defines the JSON contract we will map to
 * whichever bureau is contracted. Keep the mapping in one place and confirm
 * field names with the provider's integration guide before go-live.
 */

export interface BureauOptions {
  baseUrl: string;
  apiKey: string;
  path?: string;
  timeoutMs?: number;
}

const bureauResponse = z.object({
  reference: z.string().optional(),
  // Risk-critical booleans are required. A missing flag must never default to
  // "clean" — that is how a stolen car becomes a verified listing.
  vinMatch: z.boolean(),
  engineNumberMatch: z.boolean(),
  stolen: z.boolean(),
  writeOff: z.boolean(),
  encumbrance: z.boolean(),
  odometerRollback: z.boolean(),
  previousOwners: z.number().int().nonnegative().optional(),
  marketValueCents: z.number().int().nonnegative().optional(),
  notes: z.array(z.string()).optional(),
});

export type BureauResponse = z.infer<typeof bureauResponse>;

export function mapBureauResponse(
  provider: string,
  reference: string,
  body: unknown,
): VehicleLookupResult {
  const parsed = bureauResponse.safeParse(body);
  if (!parsed.success) {
    throw new Error(`Unexpected vehicle-data response: ${parsed.error.message}`);
  }
  const r = parsed.data;
  return {
    provider,
    reference: r.reference ?? reference,
    vinMatch: r.vinMatch,
    engineNumberMatch: r.engineNumberMatch,
    stolen: r.stolen,
    writeOff: r.writeOff,
    encumbrance: r.encumbrance,
    odometerRollback: r.odometerRollback,
    previousOwners: r.previousOwners ?? 0,
    marketValueCents: r.marketValueCents ?? 0,
    notes: r.notes ?? [],
    checkedAt: new Date().toISOString(),
  };
}

export class HttpVehicleDataProvider implements VehicleDataProvider {
  readonly name = "http-bureau";
  private readonly url: string;

  constructor(private readonly options: BureauOptions) {
    this.url = `${options.baseUrl.replace(/\/$/, "")}${options.path ?? "/vehicle/lookup"}`;
  }

  async lookup(request: VehicleLookupRequest): Promise<VehicleLookupResult> {
    const body = await postJson<unknown>(
      this.url,
      {
        vin: request.vin.toUpperCase(),
        registrationNumber: request.registrationNumber,
      },
      {
        headers: { authorization: `Bearer ${this.options.apiKey}` },
        timeoutMs: this.options.timeoutMs ?? 15_000,
        retries: 1,
      },
    );
    return mapBureauResponse(
      this.name,
      `bureau_${request.vin.slice(-6)}`,
      body,
    );
  }
}
