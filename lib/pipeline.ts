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
  const noHurry = /\b(no hurry|no rush|whenever|take your time|not urgent|no urgency|no deadline|no fixed date|no specific date)\b/i.test(text);
  if (deadline && noHurry) {
    out.push({
      kind: "contradiction",
      aItemId: deadline.id,
      bItemId: deadline.id,
      explanation: "A launch date is stated, and the request also says there is no rush. One of the two is the real constraint.",
    });
  }
  const onePage = items.find((i) => i.field === "pages" && i.state === "confirmed" && /^1 page\b|^one page\b/i.test(i.label));
  const appish = items.find((i) => i.state === "confirmed" && /login|accounts|dashboard|app\b|admin panel/i.test(i.label));
  if (onePage && appish) {
    out.push({
      kind: "contradiction",
      aItemId: onePage.id,
      bItemId: appish.id,
      explanation: `The request says one page and also asks for ${appish.label.toLowerCase()}. That is more than a page's worth of work.`,
    });
  }
  const byField = new Map<string, Item[]>();
  for (const i of items) {
    const list = byField.get(i.field) ?? [];
    list.push(i);
    byField.set(i.field, list);
  }
  const stem = (label: string) =>
    new Set(
      label
        .toLowerCase()
        .replace(/^no /, "")
        .replace(/[^a-z0-9 ]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 3),
    );
  for (const [, list] of byField) {
    const negative = list.find((i) => /^no /i.test(i.label));
    const positive = negative
      ? list.find((i) => {
          if (/^no /i.test(i.label)) return false;
          const a = stem(i.label);
          const b = stem(negative.label);
          return [...b].some((w) => a.has(w));
        })
      : undefined;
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
  // One fact, one line: the model and the rules often find the same thing twice.
  const seenLabels = new Set<string>();
  merged.items = merged.items.filter((i) => {
    const key = `${i.field}:${i.label.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim()}`;
    if (seenLabels.has(key)) return false;
    seenLabels.add(key);
    return true;
  });
  // Two answers to one question are a conflict, not two confirmed facts.
  const byField = new Map<string, Item[]>();
  for (const item of merged.items) {
    if (item.state !== "confirmed") continue;
    const list = byField.get(item.field) ?? [];
    list.push(item);
    byField.set(item.field, list);
  }
  const contested: { field: string; items: Item[] }[] = [];
  for (const [field, list] of byField) {
    if (list.length < 2) continue;
    const positive = list.filter((i) => !/^no /i.test(i.label));
    const negative = list.filter((i) => /^no /i.test(i.label));
    const stemOf = (label: string) => new Set(label.toLowerCase().replace(/^no /, "").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 3));
    const bothPolarities = positive.some((pos) => negative.some((neg) => {
      const a = stemOf(pos.label);
      return [...stemOf(neg.label)].some((w) => a.has(w));
    }));
    const twoValues = ["pages", "budget", "deadline"].includes(field) && list.length > 1;
    if (!bothPolarities && !twoValues) continue;
    for (const item of list) {
      item.state = "unclear";
      item.decision = "the request answers this twice, differently";
    }
    contested.push({ field, items: list });
  }

  const gaps = computeGaps(merged.items);
  const conflicts = detectConflicts(text, merged.items);
  for (const c of contested) {
    conflicts.unshift({
      kind: "contradiction",
      aItemId: c.items[0].id,
      bItemId: c.items[1].id,
      explanation: `Two different answers to ${c.field.replace(/_/g, " ")}: ${c.items.map((i) => `"${i.quote ?? i.label}"`).join(" and ")}. One of them is the real answer.`,
    });
  }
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
