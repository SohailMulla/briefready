"use client";

import type { Gap } from "@/lib/types";

export default function GapChecklist({ gaps }: { gaps: Gap[] }) {
  return (
    <section className="no-print">
      <h2>The nine decisions a website request usually leaves open</h2>
      <div className="card" style={{ padding: "6px 16px" }}>
        {gaps.map((g) => (
          <div key={g.field} className="field">
            <div className="small muted">{g.label}</div>
            <div>
              {g.state === "answered" && <span className="pill confirmed">answered</span>}
              {g.state === "unclear" && <span className="pill unclear">unclear</span>}
              {g.state === "open" && <span className="pill missing">to be confirmed</span>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
