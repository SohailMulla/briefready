"use client";

import type { Item, VagueTerm } from "@/lib/types";

interface Props {
  items: Item[];
  vague: VagueTerm[];
  onSelect: (item: Item) => void;
}

const ORDER: Item["state"][] = ["confirmed", "unclear"];

export default function ReviewPanel({ items, vague, onSelect }: Props) {
  return (
    <div>
      {ORDER.map((state) => {
        const list = items.filter((i) => i.state === state);
        return (
          <section key={state} style={{ marginBottom: 18 }}>
            <h2>{state === "confirmed" ? "Confirmed" : "Unclear"}</h2>
            {list.length === 0 ? (
              <p className="muted small">
                {state === "confirmed" ? "Nothing is stated plainly yet." : "Nothing unclear in this request."}
              </p>
            ) : (
              list.map((i) => (
                <div
                  key={i.id}
                  className={`item ${i.state}`}
                  role={i.span ? "button" : undefined}
                  tabIndex={i.span ? 0 : undefined}
                  aria-label={i.span ? `${i.label}. Jump to the phrase in the request.` : undefined}
                  onClick={() => onSelect(i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(i);
                    }
                  }}
                  style={{ cursor: i.span ? "pointer" : "default" }}
                >
                  <div>
                    <span className={`pill ${i.state}`}>{i.state}</span>
                    <span className="label">{i.label}</span>
                  </div>
                  {i.quote && <div className="quote">&ldquo;{i.quote}&rdquo;</div>}
                  {i.decision && <div className="small muted">Hides: {i.decision}</div>}
                </div>
              ))
            )}
          </section>
        );
      })}

      <section className="no-print">
        <h2>Vague wording</h2>
        {vague.length === 0 ? (
          <p className="muted small">No vague wording found in this request.</p>
        ) : (
          vague.map((v) => (
            <div key={`${v.span.start}-${v.term}`} className="item unclear">
              <div>
                <span className="pill unclear">word</span>
                <span className="label">&ldquo;{v.term}&rdquo;</span>
              </div>
              <div className="small muted">Hides: {v.decision}</div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
