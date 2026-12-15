"use client";

import { useState } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import { csrfHeaders } from "@/lib/csrf";

export default function PasskeyManager() {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function addPasskey() {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const optionsRes = await fetch("/api/auth/passkey/register/options", {
        method: "POST",
        headers: { "content-type": "application/json", ...csrfHeaders() },
        body: "{}",
      });
      const options = await optionsRes.json();
      if (!optionsRes.ok) {
        setError(options.error ?? "couldn't start passkey setup");
        return;
      }

      const attestation = await startRegistration({ optionsJSON: options.options });

      const verifyRes = await fetch("/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "content-type": "application/json", ...csrfHeaders() },
        body: JSON.stringify({ challengeId: options.challengeId, response: attestation }),
      });
      const data = await verifyRes.json();
      if (!verifyRes.ok) {
        setError(data.error ?? "couldn't add that passkey");
        return;
      }
      setStatus("passkey added · use it to sign in next time");
    } catch {
      setError("passkey setup was cancelled or isn't available on this device");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card" style={{ padding: 26, marginTop: 24 }}>
      <h2 style={{ fontSize: "1.3rem", marginBottom: 8 }}>passkeys</h2>
      <p className="muted">
        fingerprint, face or device pin · phishing-resistant · replaces the text code · add one per
        device
      </p>
      <button className="btn btn-primary" onClick={addPasskey} disabled={busy}>
        {busy ? "waiting for your device…" : "add a passkey"}
      </button>
      {status && <p style={{ color: "var(--ok)", marginTop: 14 }}>{status}</p>}
      {error && <p style={{ color: "var(--danger)", marginTop: 14 }}>{error}</p>}
    </div>
  );
}
