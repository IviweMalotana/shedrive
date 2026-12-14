import Link from "next/link";
import { ListingCard } from "@/components/ListingCard";
import { listLiveListings, stats } from "@/server/services/catalog";

const STEPS = [
  {
    n: "01",
    t: "Create your account",
    d: "Verify your ID and phone number, and add a bank account in your name.",
  },
  {
    n: "02",
    t: "Choose a car or list yours",
    d: "Every listing comes with a history report, an independent inspection and a roadworthy certificate.",
  },
  {
    n: "03",
    t: "Pay through the attorney's trust account",
    d: "The buyer pays into an independent attorney's trust account. SheDrive never holds the money.",
  },
  {
    n: "04",
    t: "Transfer and handover",
    d: "We lodge the change of ownership, hand over at a safe location, and the attorney releases the funds after seven days.",
  },
];

const BENEFITS = [
  {
    t: "Verified sellers",
    d: "Every seller confirms their ID, phone number and bank account before listing a car.",
  },
  {
    t: "Inspected vehicles",
    d: "Each car passes a history check, a physical inspection and a roadworthy certificate before it goes live.",
  },
  {
    t: "Protected payments",
    d: "The buyer pays into an independent attorney's trust account. Funds are released only after transfer and handover.",
  },
];

export default async function HomePage() {
  const listings = (await listLiveListings()).slice(0, 3);
  const s = await stats();

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="eyebrow">Women-only car marketplace</p>
            <h1 className="display">
              Find a car you can trust. Sell one without the risk.
            </h1>
            <p className="hero-copy">
              SheDrive is a women-only marketplace for buying and selling used cars in South
              Africa. Every seller is verified, every car is inspected, and your money stays in an
              attorney&apos;s trust account until the transfer is complete.
            </p>

            <form className="search-bar" action="/browse" method="get">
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

            <div className="row" style={{ marginTop: 22 }}>
              <Link href="/browse" className="btn">
                Browse all cars
              </Link>
              <Link href="/sell" className="btn btn-ghost">
                Sell your car
              </Link>
            </div>
          </div>

          <div className="hero-poster">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/cars/hero.jpg" alt="A classic car on an open road" />
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="grid grid-3">
            <div className="panel">
              <div className="stat">{s.liveListings}</div>
              <p className="small muted" style={{ margin: 0 }}>
                verified cars for sale
              </p>
            </div>
            <div className="panel">
              <div className="stat">21</div>
              <p className="small muted" style={{ margin: 0 }}>
                checks on every listing
              </p>
            </div>
            <div className="panel">
              <div className="stat">R0</div>
              <p className="small muted" style={{ margin: 0 }}>
                of client money held by SheDrive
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
              <h2 className="section-title">Sell your car with confidence</h2>
              <p style={{ maxWidth: 560, marginBottom: 0 }}>
                List your car in minutes. We check its history, arrange the inspection and handle
                the paperwork, while the buyer&apos;s payment sits safely in an attorney&apos;s
                trust account.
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
