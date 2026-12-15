import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/server/session";
import { assertCsrf } from "@/server/auth/cookies";
import { listLiveListings } from "@/server/services/catalog";
import { createListing } from "@/server/services/listings";

export async function GET() {
  const listings = await listLiveListings();
  return NextResponse.json({
    listings: listings.map((v) => ({
      id: v.listing.id,
      priceCents: v.listing.askPriceCents,
      vehicle: {
        make: v.vehicle.make,
        model: v.vehicle.model,
        year: v.vehicle.year,
        mileageKm: v.vehicle.mileageKm,
      },
      sellerTier: v.seller.trustTier,
      riskDecision: v.risk?.decision ?? "UNASSESSED",
    })),
  });
}

const createSchema = z.object({
  make: z.string().min(1).max(40),
  model: z.string().min(1).max(60),
  variant: z.string().max(60).optional(),
  year: z.number().int().min(1950).max(2030),
  mileageKm: z.number().int().min(0).max(2_000_000),
  vin: z.string().min(11).max(20),
  registrationNumber: z.string().min(3).max(20),
  province: z.string().min(2).max(30),
  askPriceCents: z.number().int().min(1_000_000).max(500_000_000),
  description: z.string().min(20).max(2000),
});

export async function POST(request: Request) {
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "something's off with that listing", issues: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "sign in first" }, { status: 401 });
  }
  if (!assertCsrf(request)) {
    return NextResponse.json({ error: "security check failed · refresh + try again" }, { status: 403 });
  }
  const result = await createListing({ sellerId: user.id, ...parsed.data });

  return NextResponse.json(
    {
      listing: result.listing,
      risk: {
        score: result.risk.score,
        band: result.risk.band,
        decision: result.risk.decision,
        reasons: result.risk.reasons,
      },
      gate: result.gate,
      needsWork: result.needsWork,
    },
    { status: 201 },
  );
}
