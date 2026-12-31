"use client";

import { useState } from "react";
import type { Review } from "@/lib/types";
import { compareReply, type ReplyComparison, type ReplyState } from "@/lib/compare";
import { mask } from "@/lib/redact";

const HEADING: Record<ReplyState, string> = {
  changed: "Answered, but differently from the first message",
  asked: "The client asked you something",
  new: "New in the reply",
  answered: "Answered by the reply",
  still_unclear: "Still unclear",
  still_open: "Still open",
};

const TONE: Record<ReplyState, string> = {
  changed: "unclear",
  asked: "builder",
  new: "confirmed",
  answered: "confirmed",
  still_unclear: "unclear",
  still_open: "missing",
};

export default function ReplyCheck({ review, redact = true }: { review: Review; redact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [result, setResult] = useState<ReplyComparison | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function compare() {
    if (!replyText.trim()) {
      setError("Paste the client's reply first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: redact ? mask(replyText) : replyText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data?.error === "string" ? data.error : "That reply could not be read.");
        setResult(null);
      } else {
        setResult(compareReply(review, data as Review, redact ? mask(replyText) : replyText));
      }
    } catch {
      setError("The review service did not answer. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  const groups: ReplyState[] = ["changed", "asked", "new", "answered", "still_unclear", "still_open"];

  return (
    <section className="no-print" style={{ marginTop: 26 }}>
      <div className="row spread">
        <h2>The client replied? Check the reply against this brief</h2>
        <button className="small" onClick={() => setOpen((v) => !v)}>
          {open ? "Hide" : "Open"}
        </button>
      </div>
      {!open && (
        <p className="small muted" style={{ margin: 0 }}>
          Paste their reply and see which open decisions it settles, which it changes, and which are still open. No
          model call: the same rules run on the reply, so a changed number is shown as changed.
        </p>
      )}
      {open && (
        <>
          <textarea
            aria-label="Paste the client's reply exactly as it arrived."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Paste the client's reply exactly as it arrived."
            maxLength={8000}
          />
          <div className="row" style={{ marginTop: 10 }}>
            <button className="primary" onClick={compare} disabled={loading}>
              {loading ? "Comparing…" : "Compare the reply"}
            </button>
            {result && (
              <span className="small muted">
                {result.changed} changed · {result.asked} asked · {result.answered} answered · {result.stillOpen} still open
              </span>
            )}
          </div>
          {error && (
            <div className="banner err" style={{ marginTop: 12 }}>
              {error}
            </div>
          )}
          {result && result.lines.length === 0 && (
            <p className="small muted" style={{ marginTop: 12 }}>
              The reply adds nothing this brief was waiting on.
            </p>
          )}
          {result &&
            groups.map((state) => {
              const rows = result.lines.filter((l) => l.state === state);
              if (rows.length === 0) return null;
              return (
                <div key={state} style={{ marginTop: 16 }}>
                  <div className="small muted" style={{ marginBottom: 6 }}>
                    {HEADING[state]}
                  </div>
                  {rows.map((row) => (
                    <div key={`${row.field}-${row.state}`} className="conflict" style={{ marginBottom: 8 }}>
                      <div className="small" style={{ marginBottom: 4 }}>
                        <span className={`pill ${TONE[row.state]}`}>{row.label}</span>
                      </div>
                      <div className="small">
                        {row.state === "changed" ? (
                          <>
                            First message: <i>&ldquo;{row.originalQuote}&rdquo;</i>
                            <br />
                            Reply: <i>&ldquo;{row.replyQuote}&rdquo;</i>
                          </>
                        ) : row.replyQuote ? (
                          <i>&ldquo;{row.replyQuote}&rdquo;</i>
                        ) : (
                          <span className="muted">No answer in the reply.</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
        </>
      )}
    </section>
  );
}
