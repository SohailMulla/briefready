import results from "@/eval/results.json";
import hybrid from "@/eval/hybrid-results.json";

export const metadata = { title: "BriefReady — evaluation" };

function pct(n: number) {
  return `${Math.round(n * 100)}%`;
}

export default function EvalPage() {
  const r = results as unknown as {
    generatedAt: string;
    mode: string;
    cases: number;
    confirmedPrecision: number;
    confirmedRecall: number;
    unclearRecall: number;
    missingRecall: number;
    questionCoverage: number;
    blockedByValidator: number;
    results: {
      id: string; note: string; confirmedPrecision: number; confirmedRecall: number;
      unclearRecall: number; missingRecall: number; questionCoverage: number;
      confirmedExpected: string[]; confirmedGot: string[]; unclearMissed: string[]; missingMissed: string[];
    }[];
  };

  const h = hybrid as unknown as {
    generatedAt: string; app: string; mode: string; models: string[]; cases: number;
    hybridRuns: number; localFallbacks: number; confirmedPrecision: number; confirmedRecall: number;
    unclearRecall: number; missingRecall: number; questionCoverage: number; blockedByValidator: number;
    medianDurationMs: number;
    results: { id: string; note: string; mode: string; durationMs: number; confirmedPrecision: number;
      confirmedRecall: number; unclearRecall: number; missingRecall: number; blocked: number; }[];
  };

  return (
    <main className="wrap">
      <div className="masthead">
        <div>
          <div className="brand">BriefReady</div>
          <div className="tagline">Evaluation, published as it is.</div>
        </div>
        <a className="small" href="/">Back to the tool</a>
      </div>

      <h1>{r.cases} labelled cases</h1>
      <p className="muted">
        {r.mode}. Generated {r.generatedAt.slice(0, 10)} by <code>npm run eval</code>, and the numbers below are the
        committed output, not a claim.
      </p>

      <div className="card" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 16 }}>
        <div>
          <div className="small muted">Confirmed precision</div>
          <div style={{ fontSize: 30, fontWeight: 600 }}>{pct(r.confirmedPrecision)}</div>
          <div className="small muted">of what it calls confirmed, how much was expected</div>
        </div>
        <div>
          <div className="small muted">Confirmed recall</div>
          <div style={{ fontSize: 30, fontWeight: 600 }}>{pct(r.confirmedRecall)}</div>
          <div className="small muted">of what should be confirmed, how much it caught</div>
        </div>
        <div>
          <div className="small muted">Unclear recall</div>
          <div style={{ fontSize: 30, fontWeight: 600 }}>{pct(r.unclearRecall)}</div>
          <div className="small muted">of the vague wording a builder must flag</div>
        </div>
        <div>
          <div className="small muted">Missing-field recall</div>
          <div style={{ fontSize: 30, fontWeight: 600 }}>{pct(r.missingRecall)}</div>
          <div className="small muted">of the gaps that should stay open</div>
        </div>
        <div>
          <div className="small muted">Question coverage</div>
          <div style={{ fontSize: 30, fontWeight: 600 }}>{pct(r.questionCoverage)}</div>
          <div className="small muted">open or unclear decisions that produced a question</div>
        </div>
      </div>

      <p className="small muted" style={{ marginTop: 16 }}>
        Blocked by the quote check across the set: {r.blockedByValidator}. In local mode nothing is fabricated, so this
        number is zero by construction; it moves only when a model is in the loop, which is the point of the check.
      </p>

      <h2 style={{ marginTop: 30 }}>The model path, measured separately</h2>
      <p className="small muted">
        {h.cases} of the cases above, sent to the deployed app so the provider, the merge and the quote check all run.
        Model: {h.models.join(", ") || "none"}. {h.hybridRuns} ran with the model, {h.localFallbacks} fell back to the
        rules alone. Generated {h.generatedAt.slice(0, 10)} against {h.app}.
      </p>
      <div className="card" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 16 }}>
        <div>
          <div className="small muted">Confirmed precision</div>
          <div style={{ fontSize: 26, fontWeight: 600 }}>{pct(h.confirmedPrecision)}</div>
        </div>
        <div>
          <div className="small muted">Confirmed recall</div>
          <div style={{ fontSize: 26, fontWeight: 600 }}>{pct(h.confirmedRecall)}</div>
        </div>
        <div>
          <div className="small muted">Unclear recall</div>
          <div style={{ fontSize: 26, fontWeight: 600 }}>{pct(h.unclearRecall)}</div>
        </div>
        <div>
          <div className="small muted">Missing-field recall</div>
          <div style={{ fontSize: 26, fontWeight: 600 }}>{pct(h.missingRecall)}</div>
        </div>
        <div>
          <div className="small muted">Question coverage</div>
          <div style={{ fontSize: 26, fontWeight: 600 }}>{pct(h.questionCoverage)}</div>
        </div>
        <div>
          <div className="small muted">Blocked by the quote check</div>
          <div style={{ fontSize: 26, fontWeight: 600 }}>{h.blockedByValidator}</div>
        </div>
        <div>
          <div className="small muted">Median response</div>
          <div style={{ fontSize: 26, fontWeight: 600 }}>{h.medianDurationMs}ms</div>
        </div>
      </div>
      <p className="small muted" style={{ marginTop: 10 }}>
        The model path is weaker than the rules on unclear wording and missing fields, and that is published as it is.
        The model adds paraphrase coverage; it does not replace the rules, and where its quote does not appear in the
        request the line is rejected into the blocked panel rather than shown.
      </p>

      <h2 style={{ marginTop: 26 }}>Case by case</h2>
      <div className="card" style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid var(--line)" }}>
              <th style={{ padding: "8px 6px" }}>Case</th>
              <th style={{ padding: "8px 6px" }}>Confirmed precision</th>
              <th style={{ padding: "8px 6px" }}>Confirmed recall</th>
              <th style={{ padding: "8px 6px" }}>Unclear</th>
              <th style={{ padding: "8px 6px" }}>Missing</th>
              <th style={{ padding: "8px 6px" }}>What it missed</th>
            </tr>
          </thead>
          <tbody>
            {r.results.map((c) => (
              <tr key={c.id} style={{ borderBottom: "1px solid var(--line)" }}>
                <td style={{ padding: "8px 6px" }}>
                  <strong>{c.id}</strong>
                  <div className="small muted">{c.note}</div>
                </td>
                <td style={{ padding: "8px 6px" }}>{pct(c.confirmedPrecision)}</td>
                <td style={{ padding: "8px 6px" }}>{pct(c.confirmedRecall)}</td>
                <td style={{ padding: "8px 6px" }}>{pct(c.unclearRecall)}</td>
                <td style={{ padding: "8px 6px" }}>{pct(c.missingRecall)}</td>
                <td style={{ padding: "8px 6px" }} className="small muted">
                  {[...c.unclearMissed, ...c.missingMissed].join(", ") || "nothing"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <footer>
        The cases are real requests of the kind this tool is for, written as test data. The labels are what a careful
        builder would expect, not what the engine produces: where the two disagree, the table shows the disagreement.
      </footer>
    </main>
  );
}
