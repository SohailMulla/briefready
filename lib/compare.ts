import type { FieldKey, Review } from "./types.ts";

export type ReplyState = "changed" | "answered" | "new" | "still_unclear" | "still_open" | "asked";

export interface ReplyLine {
  field: FieldKey;
  label: string;
  state: ReplyState;
  originalQuote?: string;
  replyQuote?: string;
}

export interface ReplyComparison {
  lines: ReplyLine[];
  changed: number;
  answered: number;
  stillOpen: number;
  asked: number;
}

const ORDER: Record<ReplyState, number> = { changed: 0, asked: 1, new: 2, answered: 3, still_unclear: 4, still_open: 5 };

function normalise(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Compare a client's reply against the brief built from the first request.
 * Deterministic on purpose: no model call, so a changed number is a changed
 * number and not a paraphrase of one.
 */
export function compareReply(original: Review, reply: Review, replyText = ""): ReplyComparison {
  const fields = new Set<FieldKey>();
  for (const i of original.items) fields.add(i.field);
  for (const g of original.gaps) fields.add(g.field);
  for (const i of reply.items) fields.add(i.field);

  const lines: ReplyLine[] = [];
  for (const field of fields) {
    const label =
      original.gaps.find((g) => g.field === field)?.label ??
      reply.gaps.find((g) => g.field === field)?.label ??
      field;
    const stemOf = (label: string) =>
      new Set(label.toLowerCase().replace(/^no /, "").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 3));
    const sameSubject = (a: string, b: string) => {
      const x = stemOf(a);
      return [...stemOf(b)].some((w) => x.has(w));
    };
    const allBefore = original.items.filter((i) => i.field === field && i.state === "confirmed");
    const allNow = reply.items.filter((i) => i.field === field && i.state === "confirmed");
    const beforeAll = allBefore.filter((i) => allNow.length === 0 || allNow.some((n) => sameSubject(i.label, n.label)) || allBefore.length === 1);
    const nowAll = allNow.filter((i) => allBefore.length === 0 || allBefore.some((b) => sameSubject(i.label, b.label)) || allNow.length === 1);
    const before = beforeAll[0];
    const nowConfirmed = nowAll[0];
    const nowUnclear = reply.items.find((i) => i.field === field && i.state === "unclear");
    const wasAsked = original.gaps.some((g) => g.field === field && g.state !== "answered");

    if (nowConfirmed) {
      if (!before) {
        lines.push({ field, label, state: wasAsked ? "answered" : "new", replyQuote: nowConfirmed.quote });
      } else if (
        normalise(beforeAll.map((i) => i.label).sort().join("|")) !==
          normalise(nowAll.map((i) => i.label).sort().join("|")) ||
        beforeAll.some((i) => /^no /i.test(i.label)) !== nowAll.some((i) => /^no /i.test(i.label))
      ) {
        lines.push({
          field,
          label,
          state: "changed",
          originalQuote: beforeAll.map((i) => i.quote).filter(Boolean).join(" / "),
          replyQuote: nowAll.map((i) => i.quote).filter(Boolean).join(" / "),
        });
      } else {
        lines.push({ field, label, state: "answered", replyQuote: nowConfirmed.quote });
      }
      continue;
    }
    if (nowUnclear) {
      lines.push({ field, label, state: "still_unclear", replyQuote: nowUnclear.quote });
      continue;
    }
    if (!before) lines.push({ field, label, state: "still_open" });
  }

  for (const sentence of replyText.split(/(?<=[.!?])\s+/)) {
    const text = sentence.trim();
    if (!text.endsWith("?")) continue;
    lines.push({ field: "other", label: "Question the client asked", state: "asked", replyQuote: text });
  }

  lines.sort((a, b) => ORDER[a.state] - ORDER[b.state] || a.label.localeCompare(b.label));

  return {
    lines,
    changed: lines.filter((l) => l.state === "changed").length,
    answered: lines.filter((l) => l.state === "answered" || l.state === "new").length,
    stillOpen: lines.filter((l) => l.state === "still_open" || l.state === "still_unclear").length,
    asked: lines.filter((l) => l.state === "asked").length,
  };
}
