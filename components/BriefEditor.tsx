"use client";

import type { Gap } from "@/lib/types";

interface Props {
  gaps: Gap[];
  fields: Record<string, string>;
  onChange: (field: string, value: string) => void;
}

export default function BriefEditor({ gaps, fields, onChange }: Props) {
  return (
    <section>
      <h2>The brief, editable</h2>
      <p className="small muted">
        Anything you type into a field the client did not settle is marked <strong>you added this</strong>. It never
        prints as a client requirement.
      </p>
      <div className="card" style={{ padding: "6px 16px" }}>
        {gaps.map((g) => {
          const value = fields[g.field] ?? "";
          const builder = value.trim().length > 0 && g.state !== "answered";
          return (
            <div key={g.field} className="field">
              <div className="small muted">
                <label htmlFor={`field-${g.field}`}>{g.label}</label>
                {builder && (
                  <span id={`field-${g.field}-note`} style={{ color: "var(--builder)" }}>
                    {" "}you added this
                  </span>
                )}
              </div>
              <div>
                <input
                  id={`field-${g.field}`}
                  aria-describedby={builder ? `field-${g.field}-note` : undefined}
                  value={value}
                  placeholder={g.state === "answered" ? "Answered in the request" : g.state === "unclear" ? "Unclear in the request, needs an answer" : "To be confirmed"}
                  onChange={(e) => onChange(g.field, e.target.value)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
