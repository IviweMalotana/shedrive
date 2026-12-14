import Link from "next/link";
import { formatKm, formatZAR, vehicleGradient, type ListingView } from "@/server/services/catalog";

export function ListingCard({ view }: { view: ListingView }) {
  const { listing, vehicle, seller, risk } = view;
  const photo = vehicle.photos[0];
  return (
    <Link href={`/listings/${listing.id}`} className="card listing-card">
      <div
        className="listing-media"
        style={{
          backgroundImage: photo ? `url(${photo})` : vehicleGradient(vehicle.make),
        }}
      >
        <span className="tag pill pill-ok">Verified</span>
        <span>
          {vehicle.make} {vehicle.model}
        </span>
      </div>
      <div className="listing-body">
        <div className="listing-price">{formatZAR(listing.askPriceCents)}</div>
        <div className="listing-title">
          {vehicle.year} {vehicle.make} {vehicle.model} {vehicle.variant ?? ""}
        </div>
        <div className="listing-meta">
          {formatKm(vehicle.mileageKm)} · {vehicle.province} ·{" "}
          {vehicle.financeStatus === "CLEAR" ? "Finance clear" : "Settlement on file"}
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <span className="pill pill-plum">Tier {seller.trustTier}</span>
          {risk?.decision === "ALLOW" ? (
            <span className="pill pill-ok">No flags</span>
          ) : (
            <span className="pill pill-warn">{risk?.decision ?? "Unassessed"}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
