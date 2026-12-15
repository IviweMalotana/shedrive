import { requireUser } from "@/server/auth/guard";
import PasskeyManager from "./PasskeyManager";

export const metadata = { title: "security" };

export default async function SecurityPage() {
  const { user } = await requireUser("/account/security");

  return (
    <div className="narrow section">
      <p className="eyebrow">account</p>
      <h1 style={{ fontSize: "2.2rem" }}>security</h1>
      <p className="muted">
        you&apos;re in as {user.displayName} · {user.phone.slice(0, 3)}****{user.phone.slice(-3)}
      </p>
      <PasskeyManager />
      <div className="panel" style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: "1.1rem", marginBottom: 8 }}>extra checks</h2>
        <p className="small muted" style={{ marginBottom: 0 }}>
          releasing escrow, refunding or overriding a risk decision needs a fresh code · valid for
          10 minutes · tied to this session, not just this browser
        </p>
      </div>
    </div>
  );
}
