import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { CASES } from "./cases.ts";

/**
 * The model path, measured against the deployed app.
 * It posts each case to the real /api/review, so what is measured is the
 * production pipeline including the provider, the merge and the validator.
 * Re-runnable, and it resumes: cases already in the file are skipped.
 */
const APP = process.env.APP_URL ?? "https://briefready-eta-ecru.vercel.app";
const IDS = [
  "organiser-example",
  "hinglish",
  "buried-in-thread",
  "two-voices",
  "negation",
  "negation-refusal",
  "fully-specified-clinic",
  "menu-and-orders",
  "everything-vague",
  "spelling-variants",
];

interface Row {
  id: string;
  note: string;
  mode: string;
  model?: string;
  durationMs: number;
  confirmedPrecision: number;
  confirmedRecall: number;
  unclearRecall: number;
  missingRecall: number;
  questionCoverage: number;
  blocked: number;
  confirmedGot: string[];
  confirmedExpected: string[];
  unclearMissed: string[];
  missingMissed: string[];
  removed: { label: string; reason: string }[];
}

const OUT = new URL("./hybrid-results.json", import.meta.url);
const existing: { results: Row[] } = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : { results: [] };
const done = new Set(existing.results.map((r) => r.id));

const ratio = (hit: number, total: number) => (total === 0 ? 1 : Math.round((hit / total) * 100) / 100);

for (const id of IDS) {
  if (done.has(id)) continue;
  const c = CASES.find((x) => x.id === id);
  if (!c) continue;
  const res = await fetch(`${APP}/api/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: c.text }),
  });
  const review = await res.json();
  if (!res.ok) {
    console.error(`${id}: HTTP ${res.status} ${review?.error ?? ""}`);
    break;
  }
  const items = review.items as { field: string; state: string; label: string; quote?: string }[];
  const gaps = review.gaps as { field: string; state: string }[];
  const questions = review.questions as unknown[];
  const removed = (review.removed ?? []) as { label: string; reason: string }[];

  const confirmedFields = new Set(items.filter((i) => i.state === "confirmed").map((i) => i.field));
  const expected = new Set(c.confirmedFields);
  const tp = [...confirmedFields].filter((f) => expected.has(f)).length;

  const unclearPool = new Set<string>();
  for (const i of items) if (i.state === "unclear") {
    unclearPool.add(i.label.toLowerCase());
    if (i.quote) unclearPool.add(i.quote.toLowerCase());
  }
  const unclearHits = c.unclearTerms.filter((t) => [...unclearPool].some((p) => p.includes(t.toLowerCase()) || t.toLowerCase().includes(p)));
  const openFields = new Set(gaps.filter((g) => g.state === "open").map((g) => g.field));
  const missingHits = c.missingFields.filter((f) => openFields.has(f));
  const unresolved = gaps.filter((g) => g.state !== "answered").length + items.filter((i) => i.state === "unclear").length;

  existing.results.push({
    id,
    note: c.note,
    mode: review.meta?.mode ?? "unknown",
    model: review.meta?.model,
    durationMs: review.meta?.durationMs ?? 0,
    confirmedPrecision: ratio(tp, confirmedFields.size),
    confirmedRecall: ratio(tp, expected.size),
    unclearRecall: ratio(unclearHits.length, c.unclearTerms.length),
    missingRecall: ratio(missingHits.length, c.missingFields.length),
    questionCoverage: Math.min(1, ratio(questions.length, unresolved)),
    blocked: removed.length,
    confirmedGot: [...confirmedFields],
    confirmedExpected: c.confirmedFields,
    unclearMissed: c.unclearTerms.filter((t) => !unclearHits.includes(t)),
    missingMissed: c.missingFields.filter((f) => !missingHits.includes(f)),
    removed,
  });
  writeFileSync(OUT, JSON.stringify({ results: existing.results }, null, 2));
  console.log(`${id}: ${review.meta?.mode} ${review.meta?.durationMs}ms precision ${existing.results.at(-1)!.confirmedPrecision} recall ${existing.results.at(-1)!.confirmedRecall}`);
}

const rows = existing.results;
const mean = (v: number[]) => (v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100 : 0);
const summary = {
  generatedAt: new Date().toISOString(),
  app: APP,
  mode: "model path: the deployed pipeline including the provider, the merge and the quote check",
  models: [...new Set(rows.map((r) => r.model).filter(Boolean))],
  cases: rows.length,
  hybridRuns: rows.filter((r) => r.mode === "hybrid").length,
  localFallbacks: rows.filter((r) => r.mode !== "hybrid").length,
  confirmedPrecision: mean(rows.map((r) => r.confirmedPrecision)),
  confirmedRecall: mean(rows.map((r) => r.confirmedRecall)),
  unclearRecall: mean(rows.map((r) => r.unclearRecall)),
  missingRecall: mean(rows.map((r) => r.missingRecall)),
  questionCoverage: mean(rows.map((r) => r.questionCoverage)),
  blockedByValidator: rows.reduce((a, r) => a + r.blocked, 0),
  medianDurationMs: rows.map((r) => r.durationMs).sort((a, b) => a - b)[Math.floor(rows.length / 2)] ?? 0,
  results: rows,
};
writeFileSync(OUT, JSON.stringify(summary, null, 2));
console.log(`cases ${summary.cases} | hybrid ${summary.hybridRuns} | precision ${summary.confirmedPrecision} recall ${summary.confirmedRecall} unclear ${summary.unclearRecall} missing ${summary.missingRecall} coverage ${summary.questionCoverage} blocked ${summary.blockedByValidator}`);
