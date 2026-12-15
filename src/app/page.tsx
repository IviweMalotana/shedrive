import Link from "next/link";
import { ListingCard } from "@/components/ListingCard";
import { listLiveListings, stats } from "@/server/services/catalog";

const STEPS = [
  {
    n: "01",
    t: "Create your account",
    d: "ID, phone and bank account",
  },
  {
    n: "02",
    t: "Choose a car or list yours",
    d: "History report, inspection and roadworthy included",
  },
  {
    n: "03",
    t: "Pay through trust",
    d: "Buyer pays the attorney's trust account",
  },
  {
    n: "04",
    t: "Transfer and handover",
    d: "Ownership lodged, keys handed over, funds released",
  },
];

const BENEFITS = [
  {
    t: "Verified sellers",
    d: "ID, phone and bank account checked before listing",
  },
  {
    t: "Inspected cars",
    d: "History check, physical inspection and roadworthy certificate",
  },
  {
    t: "Protected payments",
    d: "Money held in an attorney's trust account until handover",
  },
];

export default async function HomePage() {
  const listings = (await listLiveListings()).slice(0, 3);
  const s = await stats();

  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="hero-stage">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/cars/hero.jpg" alt="A classic car on an open road" />
            <div className="hero-overlay">
              <p className="hero-tag">Women-only car marketplace</p>
              <h1>Find your next car</h1>
              <p className="hero-line">Verified sellers · Inspected cars · Trust-account payments</p>
            </div>
          </div>

          <form className="search-bar hero-search" action="/browse" method="get">
            <label className="search-field">
              <span className="label">Make or model</span>
              <input className="input" name="make" placeholder="e.g. BMW, Ranger" />
            </label>
            <label className="search-field">
              <span className="label">Maximum price</span>
              <select className="select" name="max" defaultValue="">
                <option value="">Any price</option>
                <option value="200000">R200 000</option>
                <option value="300000">R300 000</option>
                <option value="500000">R500 000</option>
                <option value="800000">R800 000</option>
              </select>
            </label>
            <button className="btn btn-primary" type="submit">
              Search cars
            </button>
          </form>

          <div className="row hero-actions">
            <Link href="/browse" className="btn">
              Browse cars
            </Link>
            <Link href="/sell" className="btn btn-ghost">
              Sell your car
            </Link>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="grid grid-3">
            <div className="panel">
              <div className="stat">{s.liveListings}</div>
              <p className="small muted" style={{ margin: 0 }}>
                verified cars
              </p>
            </div>
            <div className="panel">
              <div className="stat">21</div>
              <p className="small muted" style={{ margin: 0 }}>
                checks per listing
              </p>
            </div>
            <div className="panel">
              <div className="stat">R0</div>
              <p className="small muted" style={{ margin: 0 }}>
                client money held by SheDrive
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="between" style={{ marginBottom: 26 }}>
            <div>
              <p className="eyebrow">New listings</p>
              <h2 className="section-title">Featured cars</h2>
            </div>
            <Link href="/browse" className="btn btn-sm">
              View all cars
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
          <h2 className="section-title" style={{ marginBottom: 30 }}>
            How SheDrive works
          </h2>
          <div className="grid grid-2">
            {STEPS.map((step) => (
              <div key={step.n} className="card step-card">
                <div className="step-number">{step.n}</div>
                <h3>{step.t}</h3>
                <p className="muted">{step.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <p className="eyebrow">Why SheDrive</p>
          <h2 className="section-title" style={{ marginBottom: 30 }}>
            Why buy with SheDrive
          </h2>
          <div className="grid grid-3">
            {BENEFITS.map((b) => (
              <div key={b.t} className="card benefit-card">
                <h3>{b.t}</h3>
                <p className="muted">{b.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="panel-dark sell-band">
            <div>
              <p className="eyebrow">Selling your car</p>
              <h2 className="section-title">Ready to sell your car?</h2>
              <p style={{ maxWidth: 580, marginBottom: 0 }}>
                List in minutes · History check and inspection arranged · Payment held in trust
              </p>
            </div>
            <Link href="/sell" className="btn btn-gold">
              Start your listing
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
