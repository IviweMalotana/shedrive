"use client";

import { useState } from "react";
import { startAuthentication } from "@simplewebauthn/browser";
import { csrfHeaders } from "@/lib/csrf";

function nextPath(): string {
  if (typeof window === "undefined") return "/";
  return new URLSearchParams(window.location.search).get("next") ?? "/";
}

export default function StepUpForm() {
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function request() {
    setBusy("request");
    setError(null);
    try {
      const res = await fetch("/api/auth/step-up/request", {
        method: "POST",
        headers: { "content-type": "application/json", ...csrfHeaders() },
        body: "{}",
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

  async function verify() {
    if (!challengeId) return;
    setBusy("verify");
    setError(null);
    try {
      const res = await fetch("/api/auth/step-up/verify", {
        method: "POST",
        headers: { "content-type": "application/json", ...csrfHeaders() },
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

  async function passkey() {
    setBusy("passkey");
    setError(null);
    try {
      const optionsRes = await fetch("/api/auth/step-up/passkey/options", {
        method: "POST",
        headers: { "content-type": "application/json", ...csrfHeaders() },
        body: "{}",
      });
      const options = await optionsRes.json();
      if (!optionsRes.ok) {
        setError(options.error ?? "No passkey available");
        return;
      }
      const assertion = await startAuthentication({ optionsJSON: options.options });
      const verifyRes = await fetch("/api/auth/step-up/passkey/verify", {
        method: "POST",
        headers: { "content-type": "application/json", ...csrfHeaders() },
        body: JSON.stringify({ challengeId: options.challengeId, response: assertion }),
      });
      const data = await verifyRes.json();
      if (!verifyRes.ok) {
        setError(data.error ?? "Passkey check failed");
        return;
      }
      window.location.href = nextPath();
    } catch {
      setError("Passkey check was cancelled or is not available on this device");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="narrow section">
      <p className="eyebrow">Security check</p>
      <h1 style={{ fontSize: "2.2rem" }}>Confirm it&apos;s you</h1>
      <p className="muted">
        Moving money — releasing escrow, refunding, or overriding a risk decision — needs a fresh
        check. This grant lasts ten minutes.
      </p>

      <div className="card" style={{ padding: 26, marginTop: 24 }}>
        {!challengeId ? (
          <button className="btn btn-primary" onClick={request} disabled={busy !== null}>
            {busy === "request" ? "Sending…" : "Send a code to my phone"}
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
                <span className="small muted">Verification code: </span>
                <strong className="code">{devCode}</strong>
              </div>
            )}
            <button
              className="btn btn-primary"
              onClick={verify}
              disabled={busy !== null || code.length !== 6}
            >
              {busy === "verify" ? "Verifying…" : "Confirm"}
            </button>
          </>
        )}
        {error && (
          <p style={{ color: "var(--danger)", marginTop: 16, marginBottom: 0 }}>{error}</p>
        )}

        <div className="divider" />
        <button className="btn" onClick={passkey} disabled={busy !== null}>
          {busy === "passkey" ? "Waiting for your device…" : "Use a passkey"}
        </button>
        <p className="small muted" style={{ marginTop: 10, marginBottom: 0 }}>
          Admins and attorneys with a passkey must use it for money actions.
        </p>
      </div>
    </div>
  );
}
