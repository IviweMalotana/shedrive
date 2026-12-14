import { getRepo } from "@/server/repo";
import type { Db } from "@/server/repo/types";
import type { Deal, Listing, RiskAssessment, User, Vehicle } from "@/domain/types";

export interface ListingView {
  listing: Listing;
  vehicle: Vehicle;
  seller: User;
  risk?: RiskAssessment;
}

export function formatZAR(cents: number): string {
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function formatKm(km: number): string {
  return `${new Intl.NumberFormat("en-ZA").format(km)} km`;
}

async function loadDb(): Promise<Db> {
  return (await getRepo()).loadAll();
}

function viewFrom(db: Db, listing: Listing): ListingView | null {
  const vehicle = db.vehicles.find((v) => v.id === listing.vehicleId);
  const seller = db.users.find((u) => u.id === listing.sellerId);
  if (!vehicle || !seller) return null;
  return {
    listing,
    vehicle,
    seller,
    risk: db.riskAssessments.find((r) => r.id === listing.riskAssessmentId),
  };
}

export async function getListingView(id: string): Promise<ListingView | null> {
  const db = await loadDb();
  const listing = db.listings.find((l) => l.id === id);
  return listing ? viewFrom(db, listing) : null;
}

export async function listLiveListings(): Promise<ListingView[]> {
  const db = await loadDb();
  return db.listings
    .filter((l) => l.status === "LIVE")
    .map((l) => viewFrom(db, l))
    .filter((v): v is ListingView => v !== null)
    .sort(
      (a, b) =>
        Date.parse(b.listing.publishedAt ?? b.listing.createdAt) -
        Date.parse(a.listing.publishedAt ?? a.listing.createdAt),
    );
}

export async function getDealView(id: string) {
  const db = await loadDb();
  const deal = db.deals.find((d) => d.id === id);
  if (!deal) return null;
  const listing = db.listings.find((l) => l.id === deal.listingId);
  const vehicle = listing ? db.vehicles.find((v) => v.id === listing.vehicleId) : undefined;
  const buyer = db.users.find((u) => u.id === deal.buyerId);
  const seller = db.users.find((u) => u.id === deal.sellerId);
  const escrowMatter = deal.escrowMatterId
    ? db.escrowMatters.find((m) => m.matterId === deal.escrowMatterId)
    : undefined;
  const risk = db.riskAssessments.find((r) => r.subjectId === deal.listingId);
  const dispute = db.disputes.find((d) => d.dealId === deal.id);
  if (!listing || !vehicle || !buyer || !seller) return null;
  return { deal, listing, vehicle, buyer, seller, escrowMatter, risk, dispute };
}

export async function getReviewQueue(): Promise<
  Array<{ risk: RiskAssessment; listing?: Listing; user?: User }>
> {
  const db = await loadDb();
  return db.riskAssessments
    .filter((r) => r.decision !== "ALLOW")
    .sort((a, b) => b.score - a.score)
    .map((risk) => ({
      risk,
      listing: db.listings.find((l) => l.id === risk.subjectId),
      user: db.users.find((u) => u.id === risk.subjectId),
    }));
}

export async function stats() {
  const db = await loadDb();
  return {
    liveListings: db.listings.filter((l) => l.status === "LIVE").length,
    blocked: db.riskAssessments.filter((r) => r.decision === "BLOCK").length,
    inTrust: db.escrowMatters.filter((m) => m.status === "FUNDS_IN_TRUST").length,
  };
}

const gradientFor = (make: string): string => {
  const palettes: Record<string, string> = {
    Volkswagen: "linear-gradient(135deg,#1e3a5f,#3d6b9e)",
    Toyota: "linear-gradient(135deg,#4a1f1f,#8f3b3b)",
    BMW: "linear-gradient(135deg,#1a1a2e,#3a3a5c)",
    Haval: "linear-gradient(135deg,#2b2b2b,#5c5c5c)",
    Ford: "linear-gradient(135deg,#1f3b2c,#3f7a57)",
    Suzuki: "linear-gradient(135deg,#3a2a1a,#8a6a3a)",
  };
  return palettes[make] ?? "linear-gradient(135deg,#2c2333,#5a4666)";
};

export function vehicleGradient(make: string): string {
  return gradientFor(make);
}

export type { Deal };
