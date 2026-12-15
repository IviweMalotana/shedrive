"use client";

import { useState } from "react";
import { csrfHeaders } from "@/lib/csrf";

interface Result {
  listing: { id: string; status: string };
  risk: { score: number; band: string; decision: string; reasons: string[] };
  gate: { missing: string[]; allowed: boolean };
  needsWork: boolean;
}

export default function SellPage() {
  const [form, setForm] = useState({
    make: "Volkswagen",
    model: "Polo Vivo",
    variant: "1.4 Trendline",
    year: 2019,
    mileageKm: 62000,
    vin: "WVWZZZ1KZAW123456",
    registrationNumber: "CA 123 456",
    province: "Western Cape",
    priceRands: 189900,
    description:
      "Reliable daily driver with full service history and two keys. Selling because I am upgrading.",
  });
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const update = (key: string, value: string | number) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "content-type": "application/json", ...csrfHeaders() },
        body: JSON.stringify({
          make: form.make,
          model: form.model,
          variant: form.variant,
          year: Number(form.year),
          mileageKm: Number(form.mileageKm),
          vin: form.vin,
          registrationNumber: form.registrationNumber,
          province: form.province,
          askPriceCents: Math.round(Number(form.priceRands) * 100),
          description: form.description,
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        window.location.href = "/login?next=%2Fsell";
        return;
      }
      if (!res.ok) {
        setError(data.error ?? "couldn't create that listing");
        return;
      }
      setResult(data);
    } catch {
      setError("network hiccup · try again");
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    const blocked = result.risk.decision === "BLOCK";
    return (
      <div className="narrow section">
        <p className="eyebrow">listing submitted</p>
        <h1 style={{ fontSize: "2.2rem" }}>
          {blocked ? "we can't list this car yet" : "your car is in the queue"}
        </h1>
        <p className="muted">
          status: <strong>{result.listing.status}</strong> · ref{" "}
          <span className="code">{result.listing.id}</span>
        </p>

        <div className="panel" style={{ marginTop: 20 }}>
          <div className="between">
            <strong>risk check</strong>
            <span
              className={
                blocked ? "pill pill-danger" : result.risk.decision === "REVIEW" ? "pill pill-warn" : "pill pill-ok"
              }
            >
              {result.risk.decision.toLowerCase()} · {result.risk.score}
            </span>
          </div>
          <ul className="kicker-list" style={{ marginTop: 14 }}>
            {result.risk.reasons.map((r) => (
              <li key={r}>
                <span className="cross">•</span> {r}
              </li>
            ))}
            {result.risk.reasons.length === 0 && (
              <li>
                <span className="tick">✓</span> no fraud flags tripped
              </li>
            )}
          </ul>
        </div>

        {result.gate.missing.length > 0 && (
          <div className="panel" style={{ marginTop: 16 }}>
            <strong>before this goes live</strong>
            <ul className="kicker-list" style={{ marginTop: 12 }}>
              {result.gate.missing.map((m) => (
                <li key={m}>
                  <span className="cross">✕</span> {m}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="row" style={{ marginTop: 24 }}>
          <a className="btn btn-primary" href={`/listings/${result.listing.id}`}>
            view listing
          </a>
          <button className="btn" onClick={() => setResult(null)}>
            list another car
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="narrow section">
      <p className="eyebrow">sell your car</p>
      <h1 style={{ fontSize: "2.4rem" }}>tell us about the car</h1>
      <p className="muted">
        we check the vin against a vehicle-history provider the moment you submit · you&apos;ll see
        exactly what&apos;s missing
      </p>

      <form onSubmit={submit} className="card" style={{ padding: 26, marginTop: 24 }}>
        <div className="grid grid-2">
          <div className="field">
            <label className="label" htmlFor="make">make</label>
            <input id="make" className="input" value={form.make} onChange={(e) => update("make", e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="model">model</label>
            <input id="model" className="input" value={form.model} onChange={(e) => update("model", e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="variant">variant</label>
            <input id="variant" className="input" value={form.variant} onChange={(e) => update("variant", e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="year">year</label>
            <input id="year" type="number" className="input" value={form.year} onChange={(e) => update("year", e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="mileage">mileage (km)</label>
            <input id="mileage" type="number" className="input" value={form.mileageKm} onChange={(e) => update("mileageKm", e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="vin">vin</label>
            <input id="vin" className="input" value={form.vin} onChange={(e) => update("vin", e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="reg">registration number</label>
            <input id="reg" className="input" value={form.registrationNumber} onChange={(e) => update("registrationNumber", e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="province">province</label>
            <input id="province" className="input" value={form.province} onChange={(e) => update("province", e.target.value)} />
          </div>
        </div>

        <div className="field">
          <label className="label" htmlFor="price">asking price (r)</label>
          <input id="price" type="number" className="input" value={form.priceRands} onChange={(e) => update("priceRands", e.target.value)} />
        </div>

        <div className="field">
          <label className="label" htmlFor="desc">description</label>
          <textarea id="desc" className="textarea" value={form.description} onChange={(e) => update("description", e.target.value)} />
        </div>

        <div className="warning" style={{ marginBottom: 18 }}>
          by submitting you consent to id verification · vehicle history check · popia processing
          for this sale
        </div>

        {error && <p style={{ color: "var(--danger)" }}>{error}</p>}

        <button className="btn btn-primary" disabled={loading} type="submit">
          {loading ? "checking the car…" : "lemme check it"}
        </button>
      </form>
    </div>
  );
}
