import { getRepo } from "@/server/repo";
import { recordAudit } from "@/server/repo/audit";
import { assessRisk, evaluateRules, type RiskContext } from "@/domain/risk";
import { checkGate } from "@/domain/gates";
import { vehicleDataProvider } from "@/server/adapters/vehicleData";
import type { Listing, Vehicle } from "@/domain/types";

export interface CreateListingInput {
  sellerId: string;
  make: string;
  model: string;
  variant?: string;
  year: number;
  mileageKm: number;
  vin: string;
  registrationNumber: string;
  province: string;
  askPriceCents: number;
  description: string;
}

export interface CreateListingResult {
  listing: Listing;
  vehicle: Vehicle;
  risk: ReturnType<typeof assessRisk>;
  gate: ReturnType<typeof checkGate>;
  /** True when the seller must complete more steps before publishing. */
  needsWork: boolean;
}

export async function createListing(input: CreateListingInput): Promise<CreateListingResult> {
  const repo = await getRepo();

  return repo.transaction(async (tx) => {
    const db = await tx.loadAll();
    const seller = db.users.find((u) => u.id === input.sellerId);
    if (!seller) throw new Error("Unknown seller");

  const lookup = await vehicleDataProvider().lookup({
    vin: input.vin,
    registrationNumber: input.registrationNumber,
  });

  const now = new Date().toISOString();
  const vehicleId = `veh_${Math.random().toString(36).slice(2, 9)}`;
  const listingId = `lst_${Math.random().toString(36).slice(2, 9)}`;

  const vehicle: Vehicle = {
    id: vehicleId,
    vin: input.vin.toUpperCase(),
    engineNumber: "UNVERIFIED",
    make: input.make,
    model: input.model,
    variant: input.variant,
    year: input.year,
    mileageKm: input.mileageKm,
    registrationNumber: input.registrationNumber,
    province: input.province,
    registeredOwnerName: seller.displayName,
    financeStatus: lookup.encumbrance ? "FINANCED" : "CLEAR",
    settlementLetterVerified: false,
    history: {
      provider: lookup.provider,
      checkedAt: lookup.checkedAt,
      vinMatch: lookup.vinMatch,
      engineNumberMatch: lookup.engineNumberMatch,
      stolen: lookup.stolen,
      writeOff: lookup.writeOff,
      encumbrance: lookup.encumbrance,
      odometerRollback: lookup.odometerRollback,
      previousOwners: lookup.previousOwners,
      notes: lookup.notes,
    },
    photos: [],
    marketValueCents: lookup.marketValueCents,
  };

  const bank = db.bankAccounts.find(
    (b) => b.userId === seller.id && b.verificationStatus === "VERIFIED",
  );

  const ctx: RiskContext = {
    now,
    user: {
      id: seller.id,
      status: seller.status,
      livenessPassed: Boolean(seller.identityVerifiedAt),
      idNameMatches: true,
      bankNameMatches: Boolean(bank),
      accountAgeHours: Math.max(
        1,
        Math.round((Date.parse(now) - Date.parse(seller.createdAt)) / 3_600_000),
      ),
      listingsLast24h: db.listings.filter(
        (l) => l.sellerId === seller.id && Date.parse(l.createdAt) > Date.parse(now) - 86_400_000,
      ).length,
    },
    vehicle: {
      vinMatch: lookup.vinMatch,
      engineNumberMatch: lookup.engineNumberMatch,
      stolen: lookup.stolen,
      writeOff: lookup.writeOff,
      encumbrance: lookup.encumbrance,
      settlementLetterVerified: false,
      odometerRollback: lookup.odometerRollback,
      registeredOwnerName: vehicle.registeredOwnerName,
      sellerName: seller.displayName,
      inspectionCompleted: false,
      marketPriceCents: lookup.marketValueCents,
      askPriceCents: input.askPriceCents,
    },
  };

  const risk = assessRisk({
    id: `risk_${listingId}`,
    subjectType: "LISTING",
    subjectId: listingId,
    signals: evaluateRules(ctx),
    now,
  });

  const gate = checkGate("LISTING_LIVE", {
    user: {
      identityVerified: Boolean(seller.identityVerifiedAt),
      genderVerified: Boolean(seller.genderVerifiedAt),
      bankVerified: Boolean(bank),
      sanctionsClear: Boolean(seller.sanctionsClearAt),
      status: seller.status,
    },
    vehicle: {
      historyChecked: true,
      vinMatch: lookup.vinMatch,
      engineNumberMatch: lookup.engineNumberMatch,
      stolen: lookup.stolen,
      writeOff: lookup.writeOff,
      encumbrance: lookup.encumbrance,
      settlementLetterVerified: false,
      inspectionPassed: false,
      roadworthy: false,
    },
    risk: { decision: risk.decision, band: risk.band },
  });

  const status: Listing["status"] =
    risk.decision === "BLOCK" ? "BLOCKED" : gate.allowed ? "LIVE" : "PENDING_REVIEW";

  const listing: Listing = {
    id: listingId,
    vehicleId,
    sellerId: seller.id,
    askPriceCents: input.askPriceCents,
    description: input.description,
    status,
    riskAssessmentId: risk.id,
    createdAt: now,
    publishedAt: status === "LIVE" ? now : undefined,
  };

  db.vehicles.push(vehicle);
  db.listings.push(listing);
  db.riskAssessments.push(risk);

  await tx.insert("vehicles", vehicle);
  await tx.insert("listings", listing);
  await tx.insert("riskAssessments", risk);

  await recordAudit(
    tx,
    {
      actorId: seller.id,
      actorRole: "SELLER",
      action: "LISTING_CREATED",
      entityType: "LISTING",
      entityId: listing.id,
      metadata: { status, riskDecision: risk.decision, score: risk.score },
    },
    now,
  );

  return { listing, vehicle, risk, gate, needsWork: gate.missing.length > 0 };
  });
}
