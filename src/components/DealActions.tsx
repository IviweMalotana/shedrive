"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DealActions({
  dealId,
  nextState,
  blocked,
}: {
  dealId: string;
  nextState: string | null;
  blocked: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function advance() {
    if (!nextState) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/deals/${dealId}/transition`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ to: nextState, note: "Advanced from deal room" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(`${data.message ?? "Blocked"}${data.missing?.length ? `: ${data.missing.join(", ")}` : ""}`);
        return;
      }
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="stack">
      <button className="btn btn-primary" onClick={advance} disabled={loading || !nextState || blocked}>
        {loading ? "Working…" : nextState ? `Advance to ${nextState.replaceAll("_", " ").toLowerCase()}` : "Deal complete"}
      </button>
      {blocked && (
        <p className="small" style={{ color: "var(--warn)", margin: 0 }}>
          This step is blocked until the requirements above are satisfied.
        </p>
      )}
      {error && (
        <p className="small" style={{ color: "var(--danger)", margin: 0 }}>
          {error}
        </p>
      )}
    </div>
  );
}
