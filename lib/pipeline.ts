import type { Conflict, Item, ModelItem, Review, ReviewMeta } from "./types.ts";
import { computeGaps, runRules } from "./rules/index.ts";
import { mergeItems } from "./merge.ts";
import { buildQuestions } from "./questions.ts";

function detectConflicts(text: string, items: Item[]): Conflict[] {
  const out: Conflict[] = [];
  const deadline = items.find((i) => i.field === "deadline" && i.state === "confirmed");
  const heavy = items.find((i) => ["integrations", "features"].includes(i.field) &&
    /payment|checkout|booking|login|accounts|catalogue/i.test(i.label));
  if (deadline && heavy && deadline.span) {
    const dayMatch = text.slice(deadline.span.start, deadline.span.end).match(/\b(\d{1,2})\b/);
    if (dayMatch && parseInt(dayMatch[1], 10) <= 7) {
      out.push({
        kind: "deadline_vs_scope",
        aItemId: deadline.id,
        bItemId: heavy.id,
        explanation: `The launch date and ${heavy.label.toLowerCase()} are close together. Confirm the date or the feature before quoting.`,
      });
    }
  }
  const contentLate = items.find((i) => i.field === "content" && i.state === "unclear" && /later|will send|will share/i.test(i.quote || ""));
  if (contentLate && deadline) {
    out.push({
      kind: "content_after_launch",
      aItemId: contentLate.id,
      bItemId: deadline.id,
      explanation: "Content is promised later but a launch date is already set. Ask which one gives way.",
    });
  }
  const byField = new Map<string, Item[]>();
  for (const i of items) {
    const list = byField.get(i.field) ?? [];
    list.push(i);
    byField.set(i.field, list);
  }
  for (const [, list] of byField) {
    const positive = list.find((i) => !/^no /i.test(i.label));
    const negative = list.find((i) => /^no /i.test(i.label));
    if (positive && negative) {
      out.push({
        kind: "contradiction",
        aItemId: positive.id,
        bItemId: negative.id,
        explanation: `The request asks for ${positive.label.toLowerCase()} and also says no ${negative.label.replace(/^no /i, "").toLowerCase()}.`,
      });
    }
  }
  return out;
}

export function buildReview(
  text: string,
  modelItems: ModelItem[] | null,
  meta: { mode: "local" | "hybrid"; model?: string; startedAt: number; modelError?: string; repairAttempted: boolean },
): Review {
  const rules = runRules(text);
  const merged = modelItems ? mergeItems(text, rules.items, modelItems) : { items: rules.items, removed: [] };
  const gaps = computeGaps(merged.items);
  const conflicts = detectConflicts(text, merged.items);
  const conflictFields = conflicts.flatMap((c) => merged.items.filter((i) => i.id === c.aItemId || i.id === c.bItemId).map((i) => i.field));
  const questions = buildQuestions(merged.items, gaps, rules.vagueTerms, conflictFields);

  const metaOut: ReviewMeta = {
    mode: meta.mode,
    model: meta.model,
    durationMs: Date.now() - meta.startedAt,
    counts: {
      confirmed: merged.items.filter((i) => i.state === "confirmed").length,
      unclear: merged.items.filter((i) => i.state === "unclear").length,
      missing: gaps.filter((g) => g.state === "open").length,
      removed: merged.removed.length,
    },
    modelError: meta.modelError,
    repairAttempted: meta.repairAttempted,
  };

  return {
    requestText: text,
    items: merged.items,
    gaps,
    vagueTerms: rules.vagueTerms,
    conflicts,
    questions,
    removed: merged.removed,
    meta: metaOut,
  };
}
