"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { csrfHeaders } from "@/lib/csrf";

export function ReviewDecision({ riskId }: { riskId: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(decision: "ALLOW" | "BLOCK") {
    if (note.trim().length < 5) {
      setError("A written reason is required.");
      return;
    }
    setLoading(decision);
    setError(null);
    const res = await fetch(`/api/admin/review/${riskId}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...csrfHeaders() },
      body: JSON.stringify({ decision, note }),
    });
    setLoading(null);
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      window.location.href = `/login?next=${encodeURIComponent("/admin/review")}`;
      return;
    }
    if (res.status === 403 && data.code === "STEP_UP_REQUIRED") {
      window.location.href = `/step-up?next=${encodeURIComponent("/admin/review")}`;
      return;
    }
    if (!res.ok) {
      setError(data.error ?? "Could not save the decision");
      return;
    }
    router.refresh();
  }

  return (
    <div className="stack" style={{ gap: 8 }}>
      <input
        className="input"
        placeholder="Reason (required, recorded in the audit log)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="row">
        <button
          className="btn btn-sm btn-primary"
          disabled={loading !== null}
          onClick={() => decide("ALLOW")}
        >
          {loading === "ALLOW" ? "Saving…" : "Allow"}
        </button>
        <button
          className="btn btn-sm"
          style={{ color: "var(--danger)" }}
          disabled={loading !== null}
          onClick={() => decide("BLOCK")}
        >
          {loading === "BLOCK" ? "Saving…" : "Block"}
        </button>
      </div>
      {error && <span className="small" style={{ color: "var(--danger)" }}>{error}</span>}
    </div>
  );
}
