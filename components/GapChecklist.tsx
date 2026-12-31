"use client";

import type { Gap } from "@/lib/types";

export default function GapChecklist({ gaps, fields = {} }: { gaps: Gap[]; fields?: Record<string, string> }) {
  return (
    <section className="no-print">
      <h2>The nine decisions a website request usually leaves open</h2>
      <div className="card" style={{ padding: "6px 16px" }}>
        {gaps.map((g) => {
          const filled = (fields[g.field] ?? "").trim().length > 0 && g.state !== "answered";
          return (
            <div key={g.field} className="field">
              <div className="small muted">{g.label}</div>
              <div>
                {g.state === "answered" && <span className="pill confirmed">answered</span>}
                {g.state === "unclear" && !filled && <span className="pill unclear">unclear</span>}
                {g.state === "open" && !filled && <span className="pill missing">to be confirmed</span>}
                {filled && <span className="pill builder">you added</span>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
