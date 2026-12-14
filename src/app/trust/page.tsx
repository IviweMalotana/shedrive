import Link from "next/link";

export const metadata = { title: "How vetting works" };

const LAYERS = [
  {
    t: "1. Membership",
    d: "South African ID, liveness/selfie match, and a women-only membership check. We store a verification result and a hash — not your raw ID number.",
  },
  {
    t: "2. Seller",
    d: "Proof of address, a bank account in the same legal name, and a check that the RC1 registration certificate is in the seller's name (or a dealer-of-record is attached).",
  },
  {
    t: "3. Vehicle",
    d: "VIN decode, stolen and write-off checks, active-finance encumbrance, mileage history, duplicate-VIN detection across listings, and image-reuse detection.",
  },
  {
    t: "4. Inspection",
    d: "A physical inspection by an independent partner (AA, Dekra, SGS) plus a roadworthy certificate. No inspection, no live listing.",
  },
  {
    t: "5. Money",
    d: "Cash is not accepted. On a cash deal the buyer pays into an independent attorney's trust account. On a financed deal the bank pays on transfer. SheDrive never holds client funds.",
  },
  {
    t: "6. Transfer & handover",
    d: "Ownership change is lodged before release. Handover happens at a partner dealership, police station or approved safe zone, with both parties' identity checked.",
  },
  {
    t: "7. After-sale",
    d: "A seven-day dispute window. The attorney freezes release if a dispute is opened. Every decision is written to a hash-chained audit log.",
  },
];

const RULES = [
  ["ID-001", "Liveness check failed", "Hard block"],
  ["ID-003", "Bank account name mismatch", "High"],
  ["ID-004", "Duplicate identity across accounts", "Hard block"],
  ["VEH-001", "VIN mismatch", "Hard block"],
  ["VEH-002", "Vehicle reported stolen", "Hard block"],
  ["VEH-003", "Write-off / salvage record", "Hard block"],
  ["VEH-004", "Active finance without verified settlement", "High"],
  ["VEH-007", "VIN listed more than once", "High"],
  ["PAY-001", "Third-party payer", "Hard block"],
  ["PAY-003", "Bank details changed <24h before payout", "Hard block"],
  ["TXN-001", "Release before ownership transfer", "Hard block"],
  ["SAN-001", "Targeted sanctions match", "Hard block"],
];

export default function TrustPage() {
  return (
    <>
      <section className="section-tight">
        <div className="narrow" style={{ paddingTop: 40 }}>
          <p className="eyebrow">Trust &amp; safety</p>
          <h1 className="display" style={{ fontSize: "2.8rem" }}>
            Trust is a pipeline, not a badge.
          </h1>
          <p className="muted" style={{ fontSize: "1.05rem" }}>
            A blue tick is easy to fake. What is hard to fake is a chain of independent checks,
            each one producing evidence, each one recorded. That is what a listing has to survive
            before it goes live.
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
          <p className="eyebrow">The rulebook</p>
          <h2 style={{ fontSize: "2rem", marginBottom: 8 }}>Named rules, not vibes</h2>
          <p className="muted" style={{ maxWidth: 640 }}>
            Every automated decision is a rule with an ID, a weight, a severity and evidence. A
            human sees the same list the system saw. That is what makes an outcome defensible if a
            seller or buyer disputes it.
          </p>
          <div className="card" style={{ marginTop: 22, padding: 0, overflow: "hidden" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Rule</th>
                  <th>What it catches</th>
                  <th>Outcome</th>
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
                      <span className={outcome === "Hard block" ? "pill pill-danger" : "pill pill-warn"}>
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
            <p className="eyebrow">What we do not promise</p>
            <h2 style={{ fontSize: "2rem" }}>Honest limits</h2>
            <ul className="kicker-list" style={{ marginTop: 16 }}>
              <li>
                <span className="cross">✕</span> We do not warrant mechanical condition beyond the
                inspection report.
              </li>
              <li>
                <span className="cross">✕</span> We do not lend money or advise on which finance
                product to take.
              </li>
              <li>
                <span className="cross">✕</span> We do not hold your money. The attorney&apos;s
                trust account does.
              </li>
              <li>
                <span className="cross">✕</span> We cannot stop a determined liar, which is why
                release is conditional and disputes freeze the funds.
              </li>
            </ul>
          </div>
          <div className="panel">
            <p className="eyebrow">If something goes wrong</p>
            <p className="small">
              Open a dispute in the deal room. The escrow attorney freezes release. Trust &amp;
              Safety reviews the evidence, and unresolved matters escalate to the firm&apos;s
              dispute process and, where appropriate, the Consumer Goods and Services Ombud or the
              Equality Court.
            </p>
            <Link href="/legal/complaints" className="btn btn-sm">
              Complaints process
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
