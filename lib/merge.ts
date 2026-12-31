import type { Item, ModelItem, RemovedItem } from "./types.ts";
import { locateQuote } from "./validate.ts";

const NUMERIC_FIELDS = new Set(["pages", "budget", "deadline"]);
const STOPWORDS = new Set(["the", "and", "with", "from", "this", "that", "your", "you", "for", "into", "have", "has", "are", "was", "not", "all", "any", "can", "will", "would"]);

/** A label may not claim a word that neither its quote nor the request contains. */
function labelSupported(label: string, quote: string, text: string): boolean {
  const q = quote.toLowerCase();
  const t = text.toLowerCase();
  return label
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOPWORDS.has(w))
    .every((w) => q.includes(w) || t.includes(w));
}

function overlaps(a?: { start: number; end: number }, b?: { start: number; end: number }): boolean {
  if (!a || !b) return false;
  return Math.min(a.end, b.end) > Math.max(a.start, b.start);
}

/**
 * Merge the deterministic items with the model's items.
 * The model never wins on a number or a date: the quoted text wins.
 * An item whose quote is not in the request is not merged at all.
 */
export function mergeItems(
  text: string,
  ruleItems: Item[],
  modelItems: ModelItem[],
): { items: Item[]; removed: RemovedItem[] } {
  const items: Item[] = [...ruleItems];
  const removed: RemovedItem[] = [];

  for (const candidate of modelItems) {
    if (!candidate.label || !candidate.quote) {
      removed.push({ label: candidate.label || "(no label)", reason: "empty", quote: candidate.quote });
      continue;
    }
    const span = locateQuote(text, candidate.quote);
    if (!span) {
      removed.push({ label: candidate.label, reason: "quote_not_found", quote: candidate.quote });
      continue;
    }
    if (!labelSupported(candidate.label, candidate.quote, text)) {
      // The quote is real but the label says more than it does. That is a fabrication.
      removed.push({ label: candidate.label, reason: "label_not_in_quote", quote: candidate.quote });
      continue;
    }

    const sameField = items.filter((i) => i.field === candidate.field);
    const clash = sameField.find((i) => overlaps(i.span, span));
    if (clash) {
      // Same phrase, same field. The rules item normally wins because it cannot invent
      // anything, but not when the two disagree about whether the thing is wanted.
      if (clash.source === "rules") {
        const rulesSaysNo = /^no\b/i.test(clash.label);
        const modelSaysNo = /^no\b/i.test(candidate.label);
        if (rulesSaysNo === modelSaysNo) continue;
        items.splice(items.indexOf(clash), 1);
        removed.push({ label: clash.label, reason: "polarity_conflict", quote: clash.quote });
      }
    }
    if (NUMERIC_FIELDS.has(candidate.field) && sameField.some((i) => i.source === "rules" && i.state === "confirmed")) {
      // The rules engine already has a quoted number or date for this field.
      continue;
    }
    if (items.some((i) => i.field === candidate.field && overlaps(i.span, span))) {
      removed.push({ label: candidate.label, reason: "duplicate", quote: candidate.quote });
      continue;
    }

    items.push({
      id: `model-${candidate.field}-${span.start}`,
      field: candidate.field,
      state: candidate.state,
      label: candidate.label,
      quote: text.slice(span.start, span.end),
      span,
      decision: candidate.decision,
      source: "model",
    });
  }

  items.sort((a, b) => (a.span?.start ?? 0) - (b.span?.start ?? 0));
  return { items, removed };
}
