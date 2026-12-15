import Link from "next/link";

export const metadata = { title: "how vetting works" };

const LAYERS = [
  {
    t: "membership",
    d: "sa id · selfie + liveness check · women-only verification · we keep a result and a hash, never your raw id number",
  },
  {
    t: "seller",
    d: "proof of address · bank account in the same name · rc1 in the seller's name, or a dealer of record on the deal",
  },
  {
    t: "the car",
    d: "vin decode · stolen + write-off checks · finance encumbrance · mileage history · duplicate vin and photo-reuse detection",
  },
  {
    t: "inspection",
    d: "independent physical inspection by aa, dekra or sgs · roadworthy certificate · no inspection, no live listing",
  },
  {
    t: "the money",
    d: "no cash · cash deals pay into an independent attorney's trust account · financed deals are paid by the bank on transfer · SheDrive never holds the funds",
  },
  {
    t: "transfer + handover",
    d: "ownership lodged before release · handover at a partner dealership, police station or safe zone · id checked on both sides",
  },
  {
    t: "after-sale",
    d: "7-day dispute window · the attorney freezes release if something's wrong · every decision goes in a tamper-evident audit log",
  },
];

const RULES = [
  ["ID-001", "liveness check failed", "hard block"],
  ["ID-003", "bank account name mismatch", "high"],
  ["ID-004", "duplicate identity across accounts", "hard block"],
  ["VEH-001", "vin mismatch", "hard block"],
  ["VEH-002", "car reported stolen", "hard block"],
  ["VEH-003", "write-off or salvage record", "hard block"],
  ["VEH-004", "active finance without a verified settlement", "high"],
  ["VEH-007", "vin listed more than once", "high"],
  ["PAY-001", "third-party payer", "hard block"],
  ["PAY-003", "bank details changed <24h before payout", "hard block"],
  ["TXN-001", "release before ownership transfer", "hard block"],
  ["SAN-001", "targeted sanctions match", "hard block"],
];

export default function TrustPage() {
  return (
    <>
      <section className="section-tight">
        <div className="narrow" style={{ paddingTop: 40 }}>
          <p className="eyebrow">trust &amp; safety</p>
          <h1 className="display" style={{ fontSize: "2.8rem" }}>
            how every car gets verified
          </h1>
          <p className="muted" style={{ fontSize: "1.05rem" }}>
            independent checks · evidence on file · recorded for every listing
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="grid grid-2">
            {LAYERS.map((l) => (
              <div key={l.t} className="card" style={{ padding: 26 }}>
                <h3 style={{ fontSize: "1.2rem", marginBottom: 8 }}>{l.t}</h3>
                <p className="muted" style={{ margin: 0 }}>
                  {l.d}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: "var(--paper-2)" }}>
        <div className="container">
          <p className="eyebrow">the rulebook</p>
          <h2 style={{ fontSize: "2rem", marginBottom: 8 }}>what we check</h2>
          <p className="muted" style={{ maxWidth: 640 }}>
            every automated decision is a named rule with evidence · a human sees the same list the
            system saw · so every outcome can be explained
          </p>
          <div className="card" style={{ marginTop: 22, padding: 0, overflow: "hidden" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>rule</th>
                  <th>what it catches</th>
                  <th>outcome</th>
                </tr>
              </thead>
              <tbody>
                {RULES.map(([id, what, outcome]) => (
                  <tr key={id}>
                    <td>
                      <span className="code">{id}</span>
                    </td>
                    <td>{what}</td>
                    <td>
                      <span className={outcome === "hard block" ? "pill pill-danger" : "pill pill-warn"}>
                        {outcome}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container hero-grid">
          <div>
            <p className="eyebrow">the fine print</p>
            <h2 style={{ fontSize: "2rem" }}>what we don&apos;t promise</h2>
            <ul className="kicker-list" style={{ marginTop: 16 }}>
              <li>
                <span className="cross">✕</span> we don&apos;t warrant mechanical condition beyond
                the inspection report
              </li>
              <li>
                <span className="cross">✕</span> we don&apos;t lend money or tell you which finance
                product to take
              </li>
              <li>
                <span className="cross">✕</span> we don&apos;t hold your money · the attorney&apos;s
                trust account does
              </li>
              <li>
                <span className="cross">✕</span> we can&apos;t stop a determined liar · that&apos;s
                why release is conditional and disputes freeze the funds
              </li>
            </ul>
          </div>
          <div className="panel">
            <p className="eyebrow">if something goes wrong</p>
            <p className="small">
              open a dispute in the deal room · the attorney freezes release · trust &amp; safety
              reviews the evidence · unresolved stuff goes to the firm&apos;s dispute process and,
              where needed, the cgso or equality court
            </p>
            <Link href="/legal/complaints" className="btn btn-sm">
              how complaints work
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
