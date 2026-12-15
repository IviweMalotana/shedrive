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
    { label: "vin matches rc1 + history report", ok: vehicle.history.vinMatch },
    { label: "engine number matches", ok: vehicle.history.engineNumberMatch },
    { label: "not reported stolen", ok: !vehicle.history.stolen },
    { label: "not a write-off", ok: !vehicle.history.writeOff },
    {
      label: "finance settled or settlement letter verified",
      ok: !vehicle.history.encumbrance || Boolean(vehicle.settlementLetterVerified),
    },
    { label: "no mileage rollback", ok: !vehicle.history.odometerRollback },
    { label: "inspection passed", ok: Boolean(vehicle.inspection?.roadworthy) },
  ];

  return (
    <div className="container section">
      <Link href="/browse" className="small muted">
        ← back to shop
      </Link>

      <div className="hero-grid" style={{ marginTop: 18, alignItems: "start" }}>
        <div>
          <div
            className="listing-media"
            style={{
              background: photo
                ? `#17122b url(${photo}) center / cover no-repeat`
                : vehicleGradient(vehicle.make),
              height: 380,
              borderRadius: 26,
              border: "2px solid var(--ink)",
              boxShadow: "6px 6px 0 var(--ink)",
              fontSize: "2rem",
            }}
          >
            <span className="tag pill pill-ok">verified listing</span>
            <span>
              {vehicle.make} {vehicle.model}
            </span>
          </div>

          <div style={{ marginTop: 24 }}>
            <p className="eyebrow">{vehicle.province.toLowerCase()}</p>
            <h1 style={{ fontSize: "2.2rem" }}>
              {vehicle.year} {vehicle.make} {vehicle.model}
            </h1>
            <p className="muted" style={{ marginTop: 4 }}>
              {vehicle.variant} · {vehicle.registrationNumber}
            </p>
          </div>

          <div className="grid grid-3" style={{ marginTop: 24 }}>
            {[
              ["mileage", formatKm(vehicle.mileageKm)],
              ["year", String(vehicle.year)],
              ["owners", String(vehicle.history.previousOwners)],
              ["finance", vehicle.financeStatus === "CLEAR" ? "clear" : "settlement on file"],
              ["inspection", vehicle.inspection ? `${vehicle.inspection.score}/100` : "pending"],
              ["roadworthy", vehicle.inspection?.roadworthy ? "valid" : "pending"],
            ].map(([label, value]) => (
              <div key={label} className="panel" style={{ padding: 16 }}>
                <div className="small muted">{label}</div>
                <div style={{ fontWeight: 600 }}>{value}</div>
              </div>
            ))}
          </div>

          <h2 style={{ fontSize: "1.5rem", marginTop: 34 }}>about this car</h2>
          <p className="muted">{listing.description}</p>

          <h2 style={{ fontSize: "1.5rem", marginTop: 30 }}>what we checked</h2>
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
                  <div className="eyebrow">inspection</div>
                  <strong>{vehicle.inspection.inspector}</strong>
                </div>
                <span className="pill pill-ok">score {vehicle.inspection.score}/100</span>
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
              <div className="eyebrow">what got flagged</div>
              <ul className="kicker-list">
                {risk.signals.map((s) => (
                  <li key={s.ruleId}>
                    <span className={s.hardBlock ? "cross" : "tick"}>
                      {s.hardBlock ? "✕" : "!"}
                    </span>
                    <span>
                      <strong>{s.ruleId}</strong> {s.title} · <span className="muted">{s.detail}</span>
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
          <p className="small muted">asking price</p>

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
                tier {seller.trustTier} · {TIER_LABELS[seller.trustTier]}
              </div>
            </div>
          </div>

          <ul className="kicker-list small" style={{ marginBottom: 18 }}>
            <li>
              <span className="tick">✓</span> id + liveness verified
            </li>
            <li>
              <span className="tick">✓</span> bank account in her name
            </li>
            <li>
              <span className="tick">✓</span> history checked
            </li>
            <li>
              <span className="tick">✓</span> trust-account payment
            </li>
          </ul>

          <Link href="/deals/deal_polo" className="btn btn-primary" style={{ width: "100%" }}>
            make an offer
          </Link>
          <p className="small muted" style={{ marginTop: 12 }}>
            you never pay the seller directly · funds sit in an attorney&apos;s trust account ·
            released after transfer + handover
          </p>

          <div className="divider" />
          <div className="warning">
            <strong>handover safety</strong> · approved spots only: partner dealership, police
            station or a SheDrive safe zone · bring a friend · we log the handover
          </div>
        </aside>
      </div>
    </div>
  );
}
