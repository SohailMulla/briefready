"use client";

import type { Conflict, RemovedItem, Review } from "@/lib/types";

interface Props {
  review: Review;
  fields: Record<string, string>;
}

export default function AssumptionLedger({ review, fields }: Props) {
  const builderSupplied = Object.entries(fields).filter(([, v]) => v.trim().length > 0);
  const open = review.gaps.filter((g) => g.state === "open" && !(fields[g.field] ?? "").trim());

  return (
    <section className="no-print">
      <h2>Assumption ledger</h2>
      <div className="card">
        <p className="small">
          <span className="pill confirmed">client said</span> {review.items.filter((i) => i.state === "confirmed").length} lines carry the client&apos;s own words
        </p>
        <p className="small">
          <span className="pill builder">you added</span> {builderSupplied.length} lines you filled in
        </p>
        <p className="small" style={{ marginBottom: 0 }}>
          <span className="pill missing">still open</span> {open.length} decisions with no answer yet
        </p>
      </div>

      {review.conflicts.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <h2>Risks the request contradicts itself on</h2>
          {review.conflicts.map((c: Conflict, idx: number) => (
            <div key={idx} className="conflict">
              <div className="small">{c.explanation}</div>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 14 }}>
        <h2>Blocked by the quote check</h2>
        <div className="card">
          {review.removed.length === 0 ? (
            <p className="small muted" style={{ margin: 0 }}>
              {review.meta.mode === "hybrid"
                ? "Nothing was rejected in this request. The model ran on this request and every line it proposed carried a quote that appears in the request."
                : "Nothing was rejected in this request. This review ran on the rules alone, and the rules can only quote the request itself, so there was nothing to reject. When the model runs, any line whose quote is not in the request appears here with its reason instead of being shown as a requirement."}
            </p>
          ) : (
            review.removed.map((r: RemovedItem, idx: number) => (
              <div key={idx} className="small" style={{ marginBottom: 6 }}>
                <span className="pill missing">{r.reason.replace(/_/g, " ")}</span> {r.label}
                {r.quote && <div className="quote">&ldquo;{r.quote}&rdquo;</div>}
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
