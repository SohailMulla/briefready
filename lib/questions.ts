import type { FieldKey, Gap, Item, Question, VagueTerm } from "./types.ts";
import { GAP_FIELDS } from "./rules/lexicon.ts";

/** Base order: a date plus a content owner turns a request into a schedule. */
const BASE_ORDER: FieldKey[] = [
  "deadline", "content", "pages", "features", "integrations",
  "definition_of_done", "revisions", "payment", "hosting_domain", "budget", "audience", "other",
];

/** Fields whose answer unblocks the work behind them. */
const UNBLOCKS: Record<FieldKey, FieldKey[]> = {
  deadline: ["content", "pages", "features", "revisions", "definition_of_done"],
  content: ["deadline", "pages", "features"],
  pages: ["features", "integrations", "revisions", "definition_of_done"],
  features: ["integrations", "revisions", "definition_of_done", "payment"],
  integrations: ["features", "hosting_domain", "payment"],
  definition_of_done: ["revisions", "payment"],
  revisions: ["payment"],
  payment: [],
  hosting_domain: ["definition_of_done"],
  budget: ["features", "integrations"],
  audience: ["pages", "features"],
  other: [],
};

function score(field: FieldKey, isBlocker: boolean, inConflict: boolean): number {
  return 3 * UNBLOCKS[field].length + (isBlocker ? 2 : 0) + (inConflict ? 1 : 0);
}

export function buildQuestions(items: Item[], gaps: Gap[], vague: VagueTerm[], conflictFields: FieldKey[] = []): Question[] {
  const out: Question[] = [];
  const seen = new Set<string>();
  const covered = new Set<FieldKey>();

  for (const gap of gaps) {
    if (gap.state === "answered") continue;
    const meta = GAP_FIELDS.find((g) => g.field === gap.field);
    if (!meta) continue;
    const text = meta.question;
    if (seen.has(text)) continue;
    seen.add(text);
    covered.add(gap.field);
    out.push({
      id: `q-${gap.field}`,
      text,
      priority: score(gap.field, gap.field === "deadline" || gap.field === "content", conflictFields.includes(gap.field)),
      unblocks: UNBLOCKS[gap.field],
      sourceItemIds: gap.itemId ? [gap.itemId] : [],
    });
  }

  for (const term of vague) {
    if (seen.has(term.question)) continue;
    seen.add(term.question);
    const field: FieldKey = term.term.toLowerCase().includes("budget") ? "budget"
      : ["modern", "clean", "premium", "professional", "beautiful", "simple", "minimal"].includes(term.term.toLowerCase()) ? "features"
      : ["quickly", "asap", "urgently", "soon"].includes(term.term.toLowerCase()) ? "deadline"
      : "features";
    if (covered.has(field)) continue;
    covered.add(field);
    out.push({
      id: `q-vague-${term.span.start}`,
      text: term.question,
      priority: score(field, field === "deadline", false) + 1,
      unblocks: UNBLOCKS[field],
      sourceItemIds: [],
    });
  }

  out.sort((a, b) => b.priority - a.priority || BASE_ORDER.indexOf(fieldOf(a)) - BASE_ORDER.indexOf(fieldOf(b)));
  return out;
}

function fieldOf(q: Question): FieldKey {
  const m = q.id.match(/^q-(?:vague-\d+|(.+))$/);
  if (m && m[1] && BASE_ORDER.includes(m[1] as FieldKey)) return m[1] as FieldKey;
  return "other";
}

export function topQuestions(questions: Question[], n = 5): Question[] {
  return questions.slice(0, n);
}
