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
        setError(options.error ?? "Could not start passkey registration");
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
        setError(data.error ?? "Could not register the passkey");
        return;
      }
      setStatus("Passkey added. You can use it to sign in next time.");
    } catch {
      setError("Passkey registration was cancelled or is not supported on this device");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card" style={{ padding: 26, marginTop: 24 }}>
      <h2 style={{ fontSize: "1.3rem", marginBottom: 8 }}>Passkeys</h2>
      <p className="muted">
        A passkey uses your fingerprint, face or device PIN. It is phishing-resistant and replaces
        the SMS code for sign-in. Add one on each device you use.
      </p>
      <button className="btn btn-primary" onClick={addPasskey} disabled={busy}>
        {busy ? "Waiting for your device…" : "Add a passkey"}
      </button>
      {status && <p style={{ color: "var(--ok)", marginTop: 14 }}>{status}</p>}
      {error && <p style={{ color: "var(--danger)", marginTop: 14 }}>{error}</p>}
    </div>
  );
}
