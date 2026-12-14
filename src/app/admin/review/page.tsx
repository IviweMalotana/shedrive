import { ReviewDecision } from "@/components/ReviewDecision";
import { getReviewQueue } from "@/server/services/catalog";
import { getRepo } from "@/server/repo";
import { verifyAuditChain } from "@/server/audit";
import { requireAdmin } from "@/server/auth/guard";

export const metadata = { title: "Trust & Safety queue" };

export default async function AdminReviewPage() {
  await requireAdmin("/admin/review");
  const queue = await getReviewQueue();
  const db = await (await getRepo()).loadAll();
  const chainOk = verifyAuditChain(db.audit);

  return (
    <div className="container section">
      <p className="eyebrow">Internal · Trust &amp; Safety</p>
      <div className="between" style={{ marginBottom: 8 }}>
        <h1 style={{ fontSize: "2.2rem" }}>Review queue</h1>
        <span className={chainOk ? "pill pill-ok" : "pill pill-danger"}>
          Audit chain {chainOk ? "intact" : "broken"}
        </span>
      </div>
      <p className="muted" style={{ maxWidth: 640 }}>
        Every item here fired at least one risk rule. Allowing an item requires a written reason;
        the before/after decision is appended to the hash-chained audit log. Hard blocks cannot be
        overridden by score — only by an explicit, logged human decision and, where relevant, a
        fresh document.
      </p>

      <div className="stack" style={{ marginTop: 26 }}>
        {queue.map(({ risk, listing, user }) => (
          <div key={risk.id} className="card" style={{ padding: 24 }}>
            <div className="between" style={{ alignItems: "flex-start" }}>
              <div>
                <div className="row">
                  <span
                    className={
                      risk.decision === "BLOCK"
                        ? "pill pill-danger"
                        : risk.decision === "REVIEW"
                          ? "pill pill-warn"
                          : "pill pill-ok"
                    }
                  >
                    {risk.decision} · score {risk.score}
                  </span>
                  <span className="pill">{risk.subjectType}</span>
                  <span className="code">{risk.subjectId}</span>
                </div>
                <h3 style={{ fontSize: "1.15rem", marginTop: 10 }}>
                  {listing
                    ? `${listing.description.slice(0, 60)}…`
                    : user
                      ? user.displayName
                      : risk.subjectId}
                </h3>
              </div>
              <div style={{ minWidth: 300 }}>
                <ReviewDecision riskId={risk.id} />
              </div>
            </div>

            <div className="divider" />
            <table className="table">
              <thead>
                <tr>
                  <th>Rule</th>
                  <th>Category</th>
                  <th>Signal</th>
                  <th>Weight</th>
                </tr>
              </thead>
              <tbody>
                {risk.signals.map((s) => (
                  <tr key={s.ruleId}>
                    <td>
                      <strong>{s.ruleId}</strong>
                      {s.hardBlock && <span className="pill pill-danger" style={{ marginLeft: 8 }}>Hard block</span>}
                    </td>
                    <td>{s.category}</td>
                    <td>
                      {s.title}
                      <br />
                      <span className="small muted">{s.detail}</span>
                    </td>
                    <td>{s.weight}</td>
                  </tr>
                ))}
                {risk.signals.length === 0 && (
                  <tr>
                    <td colSpan={4} className="muted">
                      No signals. This item was queued manually.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {risk.reviewNote && (
              <p className="small muted" style={{ marginTop: 12, marginBottom: 0 }}>
                Last decision by {risk.decidedBy}: {risk.reviewNote}
              </p>
            )}
          </div>
        ))}

        {queue.length === 0 && (
          <div className="panel">
            <p style={{ margin: 0 }}>Queue is clear.</p>
          </div>
        )}
      </div>
    </div>
  );
}
