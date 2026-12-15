import Link from "next/link";
import { ListingCard } from "@/components/ListingCard";
import { listLiveListings, stats } from "@/server/services/catalog";

function Sparkle({ color, size = 46 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 0c.9 6.6 4.5 10.2 12 12-7.5 1.8-11.1 5.4-12 12-.9-6.6-4.5-10.2-12-12C7.5 10.2 11.1 6.6 12 0Z"
        fill={color}
        stroke="#17122b"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const STEPS = [
  {
    n: "01",
    t: "make it official",
    d: "id, phone and bank account",
  },
  {
    n: "02",
    t: "pick your ride or list yours",
    d: "history report, inspection and roadworthy included",
  },
  {
    n: "03",
    t: "pay through trust",
    d: "buyer pays the attorney's trust account",
  },
  {
    n: "04",
    t: "keys in hand",
    d: "ownership lodged, handover done, funds released",
  },
];

const BENEFITS = [
  {
    t: "verified sellers",
    d: "id, phone and bank account checked before listing",
  },
  {
    t: "inspected cars",
    d: "history check, physical inspection and roadworthy certificate",
  },
  {
    t: "protected payments",
    d: "money held in an attorney's trust account until handover",
  },
];

const TRUST = [
  "id-verified sellers",
  "independent inspection",
  "roadworthy checked",
  "attorney trust account",
];

export default async function HomePage() {
  const listings = (await listLiveListings()).slice(0, 3);
  const s = await stats();

  return (
    <>
      <section className="hero">
        <div className="container">
          <span className="sparkle sparkle-1">
            <Sparkle color="#a5f057" />
          </span>
          <span className="sparkle sparkle-2">
            <Sparkle color="#3b31ce" size={38} />
          </span>
          <span className="sparkle sparkle-3">
            <Sparkle color="#cdaed8" size={34} />
          </span>

          <div className="hero-stage">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/cars/hero.jpg" alt="A classic car on an open road" />
            <div className="hero-overlay">
              <p className="hero-tag">Women-only car marketplace</p>
              <h1>lemme find your next car</h1>
              <p className="hero-line">id-verified sellers · inspected cars · trust-account payments</p>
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
              lemme search
            </button>
          </form>

          <div className="row hero-actions">
            <Link href="/browse" className="btn">
              browse cars
            </Link>
            <Link href="/sell" className="btn btn-ghost">
              sell your car
            </Link>
          </div>
        </div>
      </section>

      <div className="trust-strip">
        <div className="container">
          <div className="row">
            {TRUST.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </div>
      </div>

      <section className="section-tight">
        <div className="container">
          <div className="grid grid-3">
            <div className="panel">
              <div className="stat">{s.liveListings}</div>
              <p className="small" style={{ margin: 0 }}>
                verified cars
              </p>
            </div>
            <div className="panel">
              <div className="stat">21</div>
              <p className="small" style={{ margin: 0 }}>
                checks per listing
              </p>
            </div>
            <div className="panel">
              <div className="stat">R0</div>
              <p className="small" style={{ margin: 0 }}>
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
              <p className="eyebrow">current faves</p>
              <h2 className="section-title">Featured cars</h2>
            </div>
            <Link href="/browse" className="btn btn-sm">
              shop all cars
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
          <p className="eyebrow">how it works</p>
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
          <p className="eyebrow">the good stuff</p>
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
              <p className="eyebrow">selling your car</p>
              <h2 className="section-title">Ready to sell your car?</h2>
              <p style={{ maxWidth: 580, marginBottom: 0 }}>
                list in minutes · history check and inspection arranged · payment held in trust
              </p>
            </div>
            <Link href="/sell" className="btn btn-gold">
              start your listing
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
