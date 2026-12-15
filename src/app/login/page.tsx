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
        setError(data.error ?? "couldn't send a code");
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
        setError(data.error ?? "that code didn't work");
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
        setError(options.error ?? "no passkey for that number");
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
        setError(data.error ?? "passkey sign-in didn't work");
        return;
      }
      window.location.href = nextPath();
    } catch {
      setError("passkey sign-in was cancelled or isn't available on this device");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="narrow section">
      <p className="eyebrow">members only</p>
      <h1 style={{ fontSize: "2.4rem" }}>sign in</h1>
      <p className="muted">
        one-time code to your phone · or a passkey · no passwords
      </p>

      <div className="card" style={{ padding: 26, marginTop: 24 }}>
        <div className="field">
          <label className="label" htmlFor="phone">
            mobile number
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
            {busy === "otp" ? "sending…" : "send me a code"}
          </button>
        ) : (
          <>
            <div className="field">
              <label className="label" htmlFor="code">
                your 6-digit code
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
                <span className="small muted">your code: </span>
                <strong className="code">{devCode}</strong>
              </div>
            )}
            <div className="row">
              <button
                className="btn btn-primary"
                onClick={verifyOtp}
                disabled={busy !== null || code.length !== 6}
              >
                {busy === "verify" ? "checking…" : "verify + sign in"}
              </button>
              <button className="btn" onClick={requestOtp} disabled={busy !== null}>
                resend
              </button>
            </div>
          </>
        )}

        <div className="divider" />
        <button className="btn" onClick={passkeySignIn} disabled={busy !== null}>
          {busy === "passkey" ? "waiting for your device…" : "use a passkey instead"}
        </button>

        {error && (
          <p style={{ color: "var(--danger)", marginTop: 16, marginBottom: 0 }}>{error}</p>
        )}
      </div>

      <p className="small muted" style={{ marginTop: 16 }}>
        never share your one-time code · SheDrive will never ask for it by phone, email or
        WhatsApp
      </p>
    </div>
  );
}
