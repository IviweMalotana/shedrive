import { requireUser } from "@/server/auth/guard";
import PasskeyManager from "./PasskeyManager";

export const metadata = { title: "Security" };

export default async function SecurityPage() {
  const { user } = await requireUser("/account/security");

  return (
    <div className="narrow section">
      <p className="eyebrow">Account</p>
      <h1 style={{ fontSize: "2.2rem" }}>Security</h1>
      <p className="muted">
        Signed in as {user.displayName} · {user.phone.slice(0, 3)}****{user.phone.slice(-3)}
      </p>
      <PasskeyManager />
      <div className="panel" style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: "1.1rem", marginBottom: 8 }}>Step-up checks</h2>
        <p className="small muted" style={{ marginBottom: 0 }}>
          Releasing escrow, refunding a deal, or overriding a risk decision requires a fresh
          one-time code. The grant lasts ten minutes and is tied to this session, not just this
          browser.
        </p>
      </div>
    </div>
  );
}
