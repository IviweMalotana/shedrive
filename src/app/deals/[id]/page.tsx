import Link from "next/link";
import { notFound } from "next/navigation";
import { DealActions } from "@/components/DealActions";
import { formatZAR, getDealView } from "@/server/services/catalog";
import { gateStatusFor } from "@/server/services/deals";
import { nextHappyPath, GATE_FOR_STATE, TRANSITION_ROLES } from "@/domain/deal";
import { requireUser } from "@/server/auth/guard";
import { listDocuments } from "@/server/storage/service";
import { DocumentUpload } from "@/components/DocumentUpload";

const CASH_PATH = [
  "OFFER_ACCEPTED",
  "BUYER_VERIFIED",
  "SALE_AGREEMENT_SIGNED",
  "INSPECTION_PASSED",
  "FUNDS_SECURED",
  "TRANSFER_LODGED",
  "HANDOVER_CONFIRMED",
  "FUNDS_RELEASED",
  "COMPLETED",
] as const;

const FINANCE_PATH = [
  "OFFER_ACCEPTED",
  "BUYER_VERIFIED",
  "FINANCE_APPLIED",
  "FINANCE_APPROVED",
  "SALE_AGREEMENT_SIGNED",
  "INSPECTION_PASSED",
  "FUNDS_SECURED",
  "TRANSFER_LODGED",
  "HANDOVER_CONFIRMED",
  "FUNDS_RELEASED",
  "COMPLETED",
] as const;

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = await getDealView(id);
  if (!view) notFound();
  const { deal, vehicle, buyer, seller, escrowMatter, risk, dispute } = view;

  const path: readonly string[] =
    deal.paymentRoute === "BANK_FINANCE" ? FINANCE_PATH : CASH_PATH;
  const currentIndex = path.indexOf(deal.state);
  const next = nextHappyPath(deal.state, deal.paymentRoute);

  const nextGate = next ? GATE_FOR_STATE[next] : undefined;
  const gate = nextGate ? await gateStatusFor(deal, nextGate) : null;
  const actor = await requireUser(`/deals/${id}`);
  const permitted = next ? (TRANSITION_ROLES[next] ?? []).includes(actor.user.role) : false;
  const documents = await listDocuments("DEAL", deal.id, actor.user);

  return (
    <div className="container section">
      <Link href={`/listings/${deal.listingId}`} className="small muted">
        ← Back to listing
      </Link>

      <div className="between" style={{ marginTop: 14, marginBottom: 26 }}>
        <div>
          <p className="eyebrow">Deal room</p>
          <h1 style={{ fontSize: "2.2rem" }}>
            {vehicle.year} {vehicle.make} {vehicle.model}
          </h1>
          <p className="muted">
            {deal.paymentRoute === "BANK_FINANCE" ? "Bank-financed" : "Attorney trust escrow"} ·{" "}
            {formatZAR(deal.agreedPriceCents)}
          </p>
        </div>
        <span className={dispute ? "pill pill-danger" : "pill pill-warn"}>
          {dispute ? "Dispute open" : deal.state.replaceAll("_", " ")}
        </span>
      </div>

      <div className="hero-grid" style={{ alignItems: "start" }}>
        <div className="stack">
          <div className="card" style={{ padding: 26 }}>
            <h2 style={{ fontSize: "1.4rem", marginBottom: 18 }}>Deal timeline</h2>
            <ul className="timeline">
              {path.map((state, i) => {
                const done = currentIndex >= 0 && i < currentIndex;
                const current = state === deal.state;
                return (
                  <li key={state} className={done ? "done" : current ? "current" : ""}>
                    <div style={{ fontWeight: current ? 700 : 500 }}>
                      {state.replaceAll("_", " ")}
                    </div>
                    <div className="small muted">
                      {done ? "Complete" : current ? "In progress" : "Pending"}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="card" style={{ padding: 26 }}>
            <h2 style={{ fontSize: "1.4rem", marginBottom: 12 }}>Event log</h2>
            <ul className="kicker-list">
              {[...deal.history].reverse().map((e, i) => (
                <li key={`${e.at}-${i}`}>
                  <span className="tick">•</span>
                  <span>
                    <strong>{e.to.replaceAll("_", " ")}</strong>{" "}
                    <span className="muted small">
                      {new Date(e.at).toLocaleDateString("en-ZA")} · {e.actorRole}
                    </span>
                    <br />
                    <span className="small muted">{e.note}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {risk && risk.signals.length > 0 && (
            <div className="card" style={{ padding: 26 }}>
              <h2 style={{ fontSize: "1.4rem", marginBottom: 12 }}>Risk signals on this deal</h2>
              <ul className="kicker-list">
                {risk.signals.map((s) => (
                  <li key={s.ruleId}>
                    <span className={s.hardBlock ? "cross" : "tick"}>{s.hardBlock ? "✕" : "!"}</span>
                    <span>
                      <strong>{s.ruleId}</strong> {s.title}
                      <br />
                      <span className="small muted">{s.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card" style={{ padding: 26 }}>
            <h2 style={{ fontSize: "1.4rem", marginBottom: 12 }}>Documents</h2>
            <ul className="kicker-list">
              {documents.map((doc) => (
                <li key={doc.id}>
                  <span className="tick">•</span>
                  <span>
                    {doc.encryption ? (
                      <a href={`/api/documents/${doc.id}/download`}>{doc.type}</a>
                    ) : (
                      <strong>{doc.type}</strong>
                    )}{" "}
                    <span className="small muted">
                      {doc.status} · scan {doc.scanStatus ?? "unknown"}
                      {doc.sizeBytes ? ` · ${Math.round(doc.sizeBytes / 1024)} KB` : ""}
                    </span>
                  </span>
                </li>
              ))}
              {documents.length === 0 && (
                <li className="small muted">No documents on this deal yet.</li>
              )}
            </ul>
            <div className="divider" />
            <DocumentUpload ownerType="DEAL" ownerId={deal.id} type="SALE_AGREEMENT" />
            <p className="small muted" style={{ marginTop: 10, marginBottom: 0 }}>
              PDF, JPEG or PNG up to 15 MB. Scanned before encryption; stored encrypted; access is
              logged.
            </p>
          </div>
        </div>

        <aside className="stack">
          <div className="panel-dark">
            <p className="eyebrow" style={{ color: "#e7c98f" }}>
              {deal.paymentRoute === "BANK_FINANCE" ? "Bank finance" : "Attorney trust"}
            </p>
            <h3 style={{ fontSize: "1.4rem" }}>
              {deal.paymentRoute === "BANK_FINANCE"
                ? "Partner bank pays on transfer"
                : "Funds held off-platform"}
            </h3>
            <p className="small" style={{ marginTop: 8 }}>
              {deal.paymentRoute === "BANK_FINANCE"
                ? "The bank settles any existing finance and pays the balance to the seller once ownership is lodged."
                : "SheDrive never holds client money. The purchase price sits in an independent law firm's trust account and is released only when the mandate's conditions are met."}
            </p>
            {escrowMatter && (
              <>
                <div className="divider" style={{ background: "rgba(255,255,255,0.15)" }} />
                <p className="small" style={{ margin: 0 }}>
                  <strong>{escrowMatter.attorneyFirm}</strong>
                  <br />
                  LPC {escrowMatter.lpcNumber} · {escrowMatter.matterId}
                  <br />
                  Status: {escrowMatter.status.replaceAll("_", " ")}
                </p>
              </>
            )}
          </div>

          {escrowMatter && (
            <div className="card" style={{ padding: 22 }}>
              <div className="eyebrow">Release conditions</div>
              <ul className="kicker-list small">
                {escrowMatter.conditions.map((c) => {
                  const done =
                    (c.includes("Cleared funds") && Boolean(deal.fundsSecuredAt)) ||
                    (c.includes("Sale agreement") && Boolean(deal.agreementDocumentId)) ||
                    (c.includes("Roadworthy") && Boolean(vehicle.inspection?.roadworthy)) ||
                    (c.includes("ownership") && Boolean(deal.transferRef)) ||
                    (c.includes("Handover") && Boolean(deal.handoverAt)) ||
                    (c.includes("dispute window") && Boolean(deal.handoverAt));
                  return (
                    <li key={c}>
                      <span className={done ? "tick" : "cross"}>{done ? "✓" : "✕"}</span>
                      {c}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="card" style={{ padding: 22 }}>
            <div className="eyebrow">Parties</div>
            <p className="small" style={{ marginBottom: 6 }}>
              <strong>Seller:</strong> {seller.displayName} · Tier {seller.trustTier}
            </p>
            <p className="small" style={{ marginBottom: 0 }}>
              <strong>Buyer:</strong> {buyer.displayName} · Tier {buyer.trustTier}
            </p>
          </div>

          <div className="card" style={{ padding: 22 }}>
            <div className="eyebrow">Next action</div>
            {gate && !gate.allowed && (
              <ul className="kicker-list small" style={{ marginBottom: 14 }}>
                {gate.missing.map((m) => (
                  <li key={m}>
                    <span className="cross">✕</span> {m}
                  </li>
                ))}
              </ul>
            )}
            {gate?.allowed && (
              <p className="small" style={{ color: "var(--ok)" }}>
                ✓ All requirements for the next step are met.
              </p>
            )}
            {!permitted && (
              <p className="small" style={{ color: "var(--warn)" }}>
                This step belongs to another party ({TRANSITION_ROLES[next ?? "COMPLETED"]?.join(", ") ?? "system"}).
                You are signed in as {actor.user.role}.
              </p>
            )}
            <DealActions dealId={deal.id} nextState={permitted ? next : null} blocked={!permitted || Boolean(gate && !gate.allowed)} />
          </div>
        </aside>
      </div>
    </div>
  );
}
