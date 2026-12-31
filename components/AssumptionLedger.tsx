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

      {review.removed.length > 0 && (
        <details style={{ marginTop: 14 }}>
          <summary className="small muted">
            {review.removed.length} item{review.removed.length === 1 ? "" : "s"} blocked by the quote check
          </summary>
          <div className="card" style={{ marginTop: 8 }}>
            {review.removed.map((r: RemovedItem, idx: number) => (
              <div key={idx} className="small" style={{ marginBottom: 6 }}>
                <span className="pill missing">{r.reason.replace(/_/g, " ")}</span> {r.label}
                {r.quote && <div className="quote">&ldquo;{r.quote}&rdquo;</div>}
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
