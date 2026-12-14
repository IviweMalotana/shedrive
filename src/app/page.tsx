import Link from "next/link";
import { ListingCard } from "@/components/ListingCard";
import { listLiveListings, stats } from "@/server/services/catalog";

export default async function HomePage() {
  const listings = (await listLiveListings()).slice(0, 3);
  const s = await stats();

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="eyebrow">Women-only · South Africa</p>
            <h1 className="display">
              Buy or sell a car without <em>gambling</em> on a stranger.
            </h1>
            <p style={{ fontSize: "1.08rem", maxWidth: 560, marginTop: 18 }} className="muted">
              Every seller is identity-verified. Every car is history-checked and independently
              inspected. The money sits in an attorney&apos;s trust account until the keys and the
              paperwork have changed hands.
            </p>
            <div className="row" style={{ marginTop: 26 }}>
              <Link href="/browse" className="btn btn-primary">
                Browse verified cars
              </Link>
              <Link href="/sell" className="btn">
                Sell your car
              </Link>
            </div>
            <p className="small muted" style={{ marginTop: 18 }}>
              No cash. No off-platform EFTs. No “send a deposit to secure it”.
            </p>
          </div>

          <div>
            <div className="hero-poster">
              <span className="stamp stamp-top">Verified · 21 checks</span>
              <span className="stamp stamp-gold stamp-bottom">Est. 2026 · Women only</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/cars/hero.jpg" alt="A classic car on an autumn road" />
              <div className="hero-caption">
                <span>The SheDrive standard</span>
                <span>No. 001 / ZA</span>
              </div>
            </div>

            <div className="hero-card">
            <p className="eyebrow" style={{ marginBottom: 6 }}>
              The gate before any deal
            </p>
            <div className="checkline">
              <span>Identity + liveness</span>
              <span className="pill pill-ok">Required</span>
            </div>
            <div className="checkline">
              <span>Women-only membership</span>
              <span className="pill pill-ok">Required</span>
            </div>
            <div className="checkline">
              <span>VIN, stolen &amp; write-off check</span>
              <span className="pill pill-ok">Required</span>
            </div>
            <div className="checkline">
              <span>Finance settlement verified with bank</span>
              <span className="pill pill-ok">Required</span>
            </div>
            <div className="checkline">
              <span>Independent inspection + roadworthy</span>
              <span className="pill pill-ok">Required</span>
            </div>
            <div className="checkline">
              <span>Funds in attorney trust</span>
              <span className="pill pill-ok">Required</span>
            </div>
            <div className="checkline">
              <span>Handover at an approved safe location</span>
              <span className="pill pill-warn">Enforced</span>
            </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="grid grid-3">
            <div className="panel">
              <div className="stat">{s.liveListings}</div>
              <p className="small muted" style={{ margin: 0 }}>
                live, fully verified listings
              </p>
            </div>
            <div className="panel">
              <div className="stat">21</div>
              <p className="small muted" style={{ margin: 0 }}>
                automated fraud checks per listing
              </p>
            </div>
            <div className="panel">
              <div className="stat">R0</div>
              <p className="small muted" style={{ margin: 0 }}>
                client money held by the platform
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="between" style={{ marginBottom: 26 }}>
            <div>
              <p className="eyebrow">Fresh listings</p>
              <h2 style={{ fontSize: "2rem" }}>Cars with receipts</h2>
            </div>
            <Link href="/browse" className="btn btn-sm">
              View all
            </Link>
          </div>
          <div className="grid grid-3">
            {listings.map((view) => (
              <ListingCard key={view.listing.id} view={view} />
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: "var(--paper-2)" }}>
        <div className="container">
          <p className="eyebrow">How it works</p>
          <h2 style={{ fontSize: "2rem", marginBottom: 30 }}>Four controlled steps</h2>
          <div className="grid grid-2">
            {[
              {
                n: "01",
                t: "Verify",
                d: "ID, liveness, bank account and women-only membership. A human reviews anything the rules engine flags.",
              },
              {
                n: "02",
                t: "Prove the car",
                d: "VIN and engine match, stolen and write-off checks, finance settlement, mileage history, then a physical inspection and roadworthy.",
              },
              {
                n: "03",
                t: "Secure the money",
                d: "The buyer pays into an independent attorney's trust account. We never touch the funds. Release conditions are written into the mandate.",
              },
              {
                n: "04",
                t: "Transfer and hand over",
                d: "Ownership is lodged, handover happens at an approved safe location, a seven-day dispute window runs, then the attorney releases.",
              },
            ].map((step) => (
              <div key={step.n} className="card" style={{ padding: 26 }}>
                <div className="eyebrow">{step.n}</div>
                <h3 style={{ fontSize: "1.3rem", marginBottom: 8 }}>{step.t}</h3>
                <p className="muted" style={{ margin: 0 }}>
                  {step.d}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container hero-grid">
          <div>
            <p className="eyebrow">Anti-scam by design</p>
            <h2 style={{ fontSize: "2rem", marginBottom: 16 }}>
              The controls are in the plumbing, not the fine print.
            </h2>
            <p className="muted">
              Screenshots are not proof of payment. A verified badge is not a vibe. Every
              decision is a named rule with evidence attached, written to a hash-chained audit
              log that staff cannot quietly edit.
            </p>
            <ul className="kicker-list" style={{ marginTop: 18 }}>
              <li>
                <span className="tick">✓</span> Bank details frozen for 24 hours before payout
              </li>
              <li>
                <span className="tick">✓</span> Third-party payers blocked automatically
              </li>
              <li>
                <span className="tick">✓</span> Release refused until ownership is lodged
              </li>
              <li>
                <span className="tick">✓</span> Human review for every hard block, with appeal
              </li>
            </ul>
          </div>
          <div className="panel-dark">
            <p className="eyebrow" style={{ color: "#e7c98f" }}>
              Rule example
            </p>
            <h3 style={{ fontSize: "1.35rem" }}>TXN-001 · Release before transfer</h3>
            <p className="small" style={{ marginTop: 10 }}>
              A seller asks for the money before the change of ownership is lodged. The gate
              refuses, the escrow attorney is notified, and the case lands in the Trust &amp;
              Safety queue with the deal history attached.
            </p>
            <div className="divider" style={{ background: "rgba(255,255,255,0.15)" }} />
            <p className="small" style={{ margin: 0 }}>
              <strong>Decision:</strong> BLOCK · <strong>Weight:</strong> 100 ·{" "}
              <strong>Override:</strong> admin only, with reason
            </p>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="panel" style={{ textAlign: "center", padding: 48 }}>
            <h2 style={{ fontSize: "2rem", marginBottom: 10 }}>
              Ready to sell without the fear?
            </h2>
            <p className="muted" style={{ maxWidth: 520, margin: "0 auto 22px" }}>
              List in about 12 minutes. We will tell you exactly what is missing before your car
              goes live.
            </p>
            <Link href="/sell" className="btn btn-primary">
              Start your listing
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
