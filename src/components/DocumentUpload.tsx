"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { csrfHeaders } from "@/lib/csrf";

export function DocumentUpload({
  ownerType,
  ownerId,
  type,
}: {
  ownerType: "USER" | "VEHICLE" | "DEAL";
  ownerId: string;
  type: "ID" | "PROOF_OF_ADDRESS" | "BANK_CONFIRMATION" | "RC1" | "ROADWORTHY" | "FINANCE_SETTLEMENT" | "SALE_AGREEMENT" | "INSPECTION_REPORT" | "PROOF_OF_PAYMENT";
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function upload() {
    if (!file) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("ownerType", ownerType);
      body.append("ownerId", ownerId);
      body.append("type", type);

      const res = await fetch("/api/documents", {
        method: "POST",
        headers: csrfHeaders(),
        body,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Upload failed");
        return;
      }
      if (data.rejected) {
        setError(
          `The scanner rejected this file (${data.document?.scanStatus ?? "unknown"}). Nothing was stored.`,
        );
        return;
      }
      setStatus("Uploaded, encrypted and queued for review.");
      setFile(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 8 }}>
      <input
        type="file"
        accept="application/pdf,image/jpeg,image/png"
        className="input"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <button className="btn btn-sm" onClick={upload} disabled={!file || busy}>
        {busy ? "Scanning and encrypting…" : "Upload document"}
      </button>
      {status && <span className="small" style={{ color: "var(--ok)" }}>{status}</span>}
      {error && <span className="small" style={{ color: "var(--danger)" }}>{error}</span>}
    </div>
  );
}
