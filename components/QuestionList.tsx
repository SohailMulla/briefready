"use client";

import { useState } from "react";
import type { Question } from "@/lib/types";

export default function QuestionList({ questions, message }: { questions: Question[]; message: string }) {
  const [copied, setCopied] = useState(false);
  const top = questions.slice(0, 5);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section>
      <div className="row spread">
        <h2>Questions, in the order that unblocks the most work</h2>
        <button className="small" onClick={copy} disabled={top.length === 0}>
          {copied ? "Copied" : "Copy as message"}
        </button>
      </div>
      {top.length === 0 ? (
        <p className="muted small">Nothing to ask. The request covers the decisions this tool checks.</p>
      ) : (
        <>
          <p className="small muted" style={{ marginBottom: 6 }}>
            The message, ready to send. Change the greeting if you want it to sound more like you.
          </p>
          <pre
            className="message-preview"
            style={{
              whiteSpace: "pre-wrap",
              fontFamily: "inherit",
              fontSize: 14,
              lineHeight: 1.55,
              background: "var(--paper, #faf8f4)",
              border: "1px solid var(--line, #e4ded3)",
              borderRadius: 10,
              padding: "12px 14px",
              margin: "0 0 14px",
              overflowX: "auto",
            }}
          >
            {message}
          </pre>
          <details>
            <summary className="small muted">The same {top.length} questions as a list</summary>
            <ol style={{ paddingLeft: 20 }}>
              {top.map((q) => (
                <li key={q.id} style={{ marginBottom: 6 }}>
                  {q.text}
                </li>
              ))}
            </ol>
          </details>
        </>
      )}
      {questions.length > 5 && (
        <details>
          <summary className="small muted">All {questions.length} questions</summary>
          <ol style={{ paddingLeft: 20 }}>
            {questions.slice(5).map((q) => (
              <li key={q.id} style={{ marginBottom: 6 }}>
                {q.text}
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
