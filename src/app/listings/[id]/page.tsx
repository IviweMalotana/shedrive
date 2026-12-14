import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatKm,
  formatZAR,
  getListingView,
  vehicleGradient,
} from "@/server/services/catalog";
import { TIER_LABELS } from "@/domain/trust";

export default async function ListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const view = await getListingView(id);
  if (!view) notFound();
  const { listing, vehicle, seller, risk } = view;
  const photo = vehicle.photos[0];

  const checks = [
    { label: "VIN matches RC1 and history report", ok: vehicle.history.vinMatch },
    { label: "Engine number matches documents", ok: vehicle.history.engineNumberMatch },
    { label: "Not reported stolen", ok: !vehicle.history.stolen },
    { label: "Not a write-off", ok: !vehicle.history.writeOff },
    {
      label: "Finance settled or verified settlement letter",
      ok: !vehicle.history.encumbrance || Boolean(vehicle.settlementLetterVerified),
    },
    { label: "No mileage rollback", ok: !vehicle.history.odometerRollback },
    { label: "Independent inspection passed", ok: Boolean(vehicle.inspection?.roadworthy) },
  ];

  return (
    <div className="container section">
      <Link href="/browse" className="small muted">
        ← Back to browse
      </Link>

      <div className="hero-grid" style={{ marginTop: 18, alignItems: "start" }}>
        <div>
          <div
            className="listing-media"
            style={{
              background: photo
                ? `#2b1a10 url(${photo}) center / cover no-repeat`
                : vehicleGradient(vehicle.make),
              height: 380,
              borderRadius: 10,
              border: "2px solid var(--ink)",
              boxShadow: "8px 8px 0 var(--ink)",
              fontSize: "2rem",
            }}
          >
            <span className="tag pill pill-ok">Verified listing</span>
            <span>
              {vehicle.make} {vehicle.model}
            </span>
          </div>

          <div style={{ marginTop: 24 }}>
            <p className="eyebrow">{vehicle.province}</p>
            <h1 style={{ fontSize: "2.2rem" }}>
              {vehicle.year} {vehicle.make} {vehicle.model}
            </h1>
            <p className="muted" style={{ marginTop: 4 }}>
              {vehicle.variant} · {vehicle.registrationNumber}
            </p>
          </div>

          <div className="grid grid-3" style={{ marginTop: 24 }}>
            {[
              ["Mileage", formatKm(vehicle.mileageKm)],
              ["Year", String(vehicle.year)],
              ["Owners", String(vehicle.history.previousOwners)],
              ["Finance", vehicle.financeStatus === "CLEAR" ? "Clear" : "Settlement on file"],
              ["Inspection", vehicle.inspection ? `${vehicle.inspection.score}/100` : "Pending"],
              ["Roadworthy", vehicle.inspection?.roadworthy ? "Valid" : "Pending"],
            ].map(([label, value]) => (
              <div key={label} className="panel" style={{ padding: 16 }}>
                <div className="small muted">{label}</div>
                <div style={{ fontWeight: 600 }}>{value}</div>
              </div>
            ))}
          </div>

          <h2 style={{ fontSize: "1.5rem", marginTop: 34 }}>The seller&apos;s story</h2>
          <p className="muted">{listing.description}</p>

          <h2 style={{ fontSize: "1.5rem", marginTop: 30 }}>What we verified</h2>
          <ul className="kicker-list">
            {checks.map((c) => (
              <li key={c.label}>
                <span className={c.ok ? "tick" : "cross"}>{c.ok ? "✓" : "✕"}</span>
                <span>{c.label}</span>
              </li>
            ))}
          </ul>

          {vehicle.inspection && (
            <div className="panel" style={{ marginTop: 24 }}>
              <div className="between">
                <div>
                  <div className="eyebrow">Inspection</div>
                  <strong>{vehicle.inspection.inspector}</strong>
                </div>
                <span className="pill pill-ok">Score {vehicle.inspection.score}/100</span>
              </div>
              <ul className="kicker-list" style={{ marginTop: 14 }}>
                {vehicle.inspection.findings.map((f) => (
                  <li key={f}>
                    <span className="tick">•</span> {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {risk && risk.signals.length > 0 && (
            <div className="panel" style={{ marginTop: 24 }}>
              <div className="eyebrow">Automated checks that fired</div>
              <ul className="kicker-list">
                {risk.signals.map((s) => (
                  <li key={s.ruleId}>
                    <span className={s.hardBlock ? "cross" : "tick"}>
                      {s.hardBlock ? "✕" : "!"}
                    </span>
                    <span>
                      <strong>{s.ruleId}</strong> {s.title} — <span className="muted">{s.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside className="card" style={{ padding: 24, position: "sticky", top: 90 }}>
          <div className="listing-price" style={{ fontSize: "2rem" }}>
            {formatZAR(listing.askPriceCents)}
          </div>
          <p className="small muted">Asking price · negotiation happens in-app</p>

          <div className="divider" />

          <div className="row" style={{ marginBottom: 14 }}>
            <span className="avatar">
              {seller.displayName
                .split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("")}
            </span>
            <div>
              <div style={{ fontWeight: 600 }}>{seller.displayName}</div>
              <div className="small muted">
                Tier {seller.trustTier} · {TIER_LABELS[seller.trustTier]}
              </div>
            </div>
          </div>

          <ul className="kicker-list small" style={{ marginBottom: 18 }}>
            <li>
              <span className="tick">✓</span> Identity &amp; liveness verified
            </li>
            <li>
              <span className="tick">✓</span> Bank account in her name
            </li>
            <li>
              <span className="tick">✓</span> Vehicle history checked
            </li>
            <li>
              <span className="tick">✓</span> Escrow-only payment
            </li>
          </ul>

          <Link href="/deals/deal_polo" className="btn btn-primary" style={{ width: "100%" }}>
            Start an escrow-protected offer
          </Link>
          <p className="small muted" style={{ marginTop: 12 }}>
            You will not pay the seller directly. Funds go to an independent attorney&apos;s
            trust account and are released only after transfer and handover.
          </p>

          <div className="divider" />
          <div className="warning">
            <strong>Handover safety.</strong> Approved locations only: partner dealership, police
            station, or a SheDrive safe zone. Bring someone with you. We log the handover.
          </div>
        </aside>
      </div>
    </div>
  );
}
