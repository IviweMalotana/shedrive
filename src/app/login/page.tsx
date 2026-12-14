"use client";

import { useState } from "react";
import { startAuthentication } from "@simplewebauthn/browser";

function nextPath(): string {
  if (typeof window === "undefined") return "/";
  return new URLSearchParams(window.location.search).get("next") ?? "/";
}

export default function LoginPage() {
  const [phone, setPhone] = useState("+27820000001");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function requestOtp() {
    setBusy("otp");
    setError(null);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not send a code");
        return;
      }
      setChallengeId(data.challengeId);
      setDevCode(data.devCode ?? null);
    } finally {
      setBusy(null);
    }
  }

  async function verifyOtp() {
    if (!challengeId) return;
    setBusy("verify");
    setError(null);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ challengeId, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Invalid code");
        return;
      }
      window.location.href = nextPath();
    } finally {
      setBusy(null);
    }
  }

  async function passkeySignIn() {
    setBusy("passkey");
    setError(null);
    try {
      const optionsRes = await fetch("/api/auth/passkey/login/options", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const options = await optionsRes.json();
      if (!optionsRes.ok) {
        setError(options.error ?? "No passkey found for that number");
        return;
      }
      const assertion = await startAuthentication({ optionsJSON: options.options });
      const verifyRes = await fetch("/api/auth/passkey/login/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ challengeId: options.challengeId, response: assertion }),
      });
      const data = await verifyRes.json();
      if (!verifyRes.ok) {
        setError(data.error ?? "Passkey sign-in failed");
        return;
      }
      window.location.href = nextPath();
    } catch {
      setError("Passkey sign-in was cancelled or is not available on this device");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="narrow section">
      <p className="eyebrow">Members only</p>
      <h1 style={{ fontSize: "2.4rem" }}>Sign in</h1>
      <p className="muted">
        We use a one-time code to your phone, or a passkey if you have added one. No passwords.
      </p>

      <div className="card" style={{ padding: 26, marginTop: 24 }}>
        <div className="field">
          <label className="label" htmlFor="phone">
            Mobile number
          </label>
          <input
            id="phone"
            className="input"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+27 82 000 0000"
          />
        </div>

        {!challengeId ? (
          <button className="btn btn-primary" onClick={requestOtp} disabled={busy !== null}>
            {busy === "otp" ? "Sending…" : "Send me a code"}
          </button>
        ) : (
          <>
            <div className="field">
              <label className="label" htmlFor="code">
                6-digit code
              </label>
              <input
                id="code"
                className="input"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
              />
            </div>
            {devCode && (
              <div className="panel" style={{ marginBottom: 16 }}>
                <span className="small muted">Development code: </span>
                <strong className="code">{devCode}</strong>
              </div>
            )}
            <div className="row">
              <button
                className="btn btn-primary"
                onClick={verifyOtp}
                disabled={busy !== null || code.length !== 6}
              >
                {busy === "verify" ? "Verifying…" : "Verify and sign in"}
              </button>
              <button className="btn" onClick={requestOtp} disabled={busy !== null}>
                Resend
              </button>
            </div>
          </>
        )}

        <div className="divider" />
        <button className="btn" onClick={passkeySignIn} disabled={busy !== null}>
          {busy === "passkey" ? "Waiting for your device…" : "Use a passkey instead"}
        </button>

        {error && (
          <p style={{ color: "var(--danger)", marginTop: 16, marginBottom: 0 }}>{error}</p>
        )}
      </div>

      <p className="small muted" style={{ marginTop: 16 }}>
        Prototype note: in development the code is shown above and logged by the console SMS
        adapter. In production it is sent by SMS and never returned by the API.
      </p>
    </div>
  );
}
