"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { csrfHeaders } from "@/lib/csrf";
import { NEXT_ACTION_LABELS } from "@/domain/deal";
import type { DealState } from "@/domain/types";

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

  const label = nextState
    ? (NEXT_ACTION_LABELS[nextState as DealState] ?? "next step")
    : "all done";

  async function advance() {
    if (!nextState) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/deals/${dealId}/transition`, {
        method: "POST",
        headers: { "content-type": "application/json", ...csrfHeaders() },
        body: JSON.stringify({ to: nextState, note: "moved from the deal room" }),
      });
      const data = await res.json();
      if (res.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent(`/deals/${dealId}`)}`;
        return;
      }
      if (res.status === 403 && data.code === "STEP_UP_REQUIRED") {
        window.location.href = `/step-up?next=${encodeURIComponent(`/deals/${dealId}`)}`;
        return;
      }
      if (!res.ok) {
        setError(
          `not yet${data.missing?.length ? ` · ${data.missing.join(" · ")}` : ` · ${data.message ?? "try again"}`}`,
        );
        return;
      }
      router.refresh();
    } catch {
      setError("network hiccup · try again");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="stack">
      <button className="btn btn-primary" onClick={advance} disabled={loading || !nextState || blocked}>
        {loading ? "one sec…" : label}
      </button>
      {blocked && (
        <p className="small" style={{ color: "var(--warn)", margin: 0 }}>
          not yet · tick the items above first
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
