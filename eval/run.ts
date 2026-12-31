import { writeFileSync } from "node:fs";
import { CASES } from "./cases.ts";
import { runRules } from "../lib/rules/index.ts";
import { buildReview } from "../lib/pipeline.ts";

interface CaseResult {
  id: string;
  note: string;
  confirmedPrecision: number;
  confirmedRecall: number;
  unclearRecall: number;
  missingRecall: number;
  questionCoverage: number;
  confirmedGot: string[];
  confirmedExpected: string[];
  unclearMissed: string[];
  missingMissed: string[];
  blocked: number;
}

function ratio(hit: number, total: number): number {
  if (total === 0) return 1;
  return Math.round((hit / total) * 100) / 100;
}

const results: CaseResult[] = [];

for (const c of CASES) {
  const rules = runRules(c.text);
  const review = buildReview(c.text, null, { mode: "local", startedAt: Date.now(), repairAttempted: false });

  const confirmedItems = review.items.filter((i) => i.state === "confirmed");
  const confirmedFields = new Set(confirmedItems.map((i) => i.field));
  const expectedConfirmed = new Set(c.confirmedFields);

  const truePositives = [...confirmedFields].filter((f) => expectedConfirmed.has(f)).length;
  const precision = ratio(truePositives, confirmedFields.size);
  const recall = ratio(truePositives, expectedConfirmed.size);

  const unclearPool = new Set<string>();
  for (const v of rules.vagueTerms) unclearPool.add(v.term.toLowerCase());
  for (const i of review.items) {
    if (i.state === "unclear") {
      unclearPool.add(i.label.toLowerCase());
      if (i.quote) unclearPool.add(i.quote.toLowerCase());
    }
  }
  const unclearHits = c.unclearTerms.filter((t) =>
    [...unclearPool].some((p) => p.includes(t.toLowerCase()) || t.toLowerCase().includes(p)),
  );
  const unclearMissed = c.unclearTerms.filter((t) => !unclearHits.includes(t));

  const openFields = new Set(review.gaps.filter((g) => g.state === "open").map((g) => g.field));
  const missingHits = c.missingFields.filter((f) => openFields.has(f as never));
  const missingMissed = c.missingFields.filter((f) => !openFields.has(f as never));

  const unresolved = review.gaps.filter((g) => g.state !== "answered").length +
    review.items.filter((i) => i.state === "unclear").length;
  const questionCoverage = ratio(review.questions.length, unresolved);

  results.push({
    id: c.id,
    note: c.note,
    confirmedPrecision: precision,
    confirmedRecall: recall,
    unclearRecall: ratio(unclearHits.length, c.unclearTerms.length),
    missingRecall: ratio(missingHits.length, c.missingFields.length),
    questionCoverage: Math.min(1, questionCoverage),
    confirmedGot: [...confirmedFields],
    confirmedExpected: c.confirmedFields,
    unclearMissed,
    missingMissed,
    blocked: review.removed.length,
  });
}

function mean(values: number[]): number {
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100;
}

const summary = {
  generatedAt: new Date().toISOString(),
  mode: "deterministic rules only (no model call)",
  cases: results.length,
  confirmedPrecision: mean(results.map((r) => r.confirmedPrecision)),
  confirmedRecall: mean(results.map((r) => r.confirmedRecall)),
  unclearRecall: mean(results.map((r) => r.unclearRecall)),
  missingRecall: mean(results.map((r) => r.missingRecall)),
  questionCoverage: mean(results.map((r) => r.questionCoverage)),
  blockedByValidator: results.reduce((a, r) => a + r.blocked, 0),
  results,
};

writeFileSync(new URL("./results.json", import.meta.url), JSON.stringify(summary, null, 2));

console.log(`cases: ${summary.cases}`);
console.log(`confirmed precision: ${summary.confirmedPrecision}`);
console.log(`confirmed recall:    ${summary.confirmedRecall}`);
console.log(`unclear recall:      ${summary.unclearRecall}`);
console.log(`missing-field recall:${summary.missingRecall}`);
console.log(`question coverage:   ${summary.questionCoverage}`);
console.log("worst cases by confirmed precision:");
for (const r of [...results].sort((a, b) => a.confirmedPrecision - b.confirmedPrecision).slice(0, 5)) {
  console.log(`  ${r.id}: precision ${r.confirmedPrecision}, expected ${r.confirmedExpected.join("/")}, got ${r.confirmedGot.join("/")}`);
}
