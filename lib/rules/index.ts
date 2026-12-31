import type { FieldKey, Gap, Item, VagueTerm } from "../types.ts";
import { FEATURES, GAP_FIELDS, NEGATORS, VAGUE } from "./lexicon.ts";

const PAGE_WORDS = ["home", "about", "contact", "services", "products", "gallery", "blog", "faq", "pricing", "team", "portfolio", "menu", "reviews", "careers"];
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const WORD_NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

function push(items: Item[], text: string, field: FieldKey, state: Item["state"], label: string, start: number, end: number, extra?: Partial<Item>) {
  const quote = text.slice(start, end);
  if (!quote.trim()) return;
  items.push({
    id: `${field}-${start}`,
    field,
    state,
    label,
    quote,
    span: { start, end },
    source: "rules",
    ...extra,
  });
}

function hasNegation(text: string, index: number): boolean {
  const before = text.slice(Math.max(0, index - 24), index).toLowerCase();
  return NEGATORS.some((n) => new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^a-z]*$`).test(before));
}

function extractPages(text: string, items: Item[]) {
  const count = /(\d+|one|two|three|four|five|six|seven|eight|nine|ten|a few|some|several)\s+(?:web\s?)?pages?\b/gi;
  let m: RegExpExecArray | null;
  while ((m = count.exec(text))) {
    const raw = m[1].toLowerCase();
    const vagueCount = ["a few", "some", "several"].includes(raw);
    const n = /\d+/.test(raw) ? parseInt(raw, 10) : WORD_NUM[raw];
    push(items, text, "pages", vagueCount ? "unclear" : "confirmed",
      vagueCount ? `Page count stated only as "${raw}"` : `${n} page${n === 1 ? "" : "s"}`,
      m.index, m.index + m[0].length,
      vagueCount ? { decision: "how many pages, and which ones" } : undefined);
  }

  const hits: { word: string; start: number; end: number }[] = [];
  for (const w of PAGE_WORDS) {
    const m = new RegExp(`\\b${w}\\b`, "i").exec(text);
    if (m) hits.push({ word: w, start: m.index, end: m.index + m[0].length });
  }
  hits.sort((a, b) => a.start - b.start);
  // A page list only counts as a page list when the request actually talks about pages.
  const mentionsPages = /\bpages?\b/i.test(text);
  if (hits.length >= 2 && mentionsPages) {
    push(items, text, "pages", "confirmed",
      `Named pages: ${hits.slice(0, 8).map((h) => h.word).join(", ")}`,
      hits[0].start, hits[hits.length - 1].end);
  }
}

function extractDeadline(text: string, items: Item[]) {
  const abs = /\b(\d{1,2})\s*(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = abs.exec(text))) {
    push(items, text, "deadline", "confirmed", `Launch by ${m[1]} ${m[2]}`, m.index, m.index + m[0].length);
  }
  const abs2 = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})\b/gi;
  while ((m = abs2.exec(text))) {
    push(items, text, "deadline", "confirmed", `Launch by ${m[1]} ${m[2]}`, m.index, m.index + m[0].length);
  }
  const rel = /\b(next|this|coming)\s+(week|month)\b|\bwithin\s+(\d+|two|three|four)\s+(days?|weeks?)\b|\bin\s+(\d+|two|three|four)\s+(days?|weeks?)\b|\bend of (the )?month\b|\bby month end\b|\bby\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/gi;
  while ((m = rel.exec(text))) {
    push(items, text, "deadline", "unclear", `Deadline stated as "${m[0]}"`, m.index, m.index + m[0].length, {
      decision: "the actual date",
    });
  }
}

function extractMoney(text: string, items: Item[]) {
  const money = /(?:₹|rs\.?|inr)\s?([\d,]+(?:\.\d+)?)\s*(k|thousand|lakh|lac|l)?|\b([\d,]+(?:\.\d+)?)\s*(k|thousand|lakh|lac)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = money.exec(text))) {
    const amount = m[1] ?? m[3];
    const unit = m[2] ?? m[4] ?? "";
    push(items, text, "budget", "confirmed", `Budget stated: ${amount}${unit}`, m.index, m.index + m[0].length);
  }
}

function extractFeatures(text: string, items: Item[]) {
  for (const entry of FEATURES) {
    for (const term of entry.terms) {
      const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      const m = re.exec(text);
      if (!m) continue;
      const negated = hasNegation(text, m.index);
      const field: FieldKey = entry.field;
      push(items, text, field, "confirmed",
        negated ? `No ${entry.label.toLowerCase()}` : entry.label,
        m.index, m.index + m[0].length,
        negated ? { decision: undefined } : undefined);
      break;
    }
  }
}

function extractContent(text: string, items: Item[]) {
  const promises = /\b(?:i|we)(?:'ll| will| would)\s+(?:send|share|provide|give)\b[^.!?\n]{0,40}/gi;
  let m: RegExpExecArray | null;
  while ((m = promises.exec(text))) {
    push(items, text, "content", "unclear", "Client supplies content, timing unstated", m.index, m.index + m[0].length, {
      decision: "when the content arrives, and whether launch waits for it",
    });
  }
}

function extractTerms(text: string, items: Item[]) {
  const revisions = /\b(\d+|one|two|three|unlimited)\s+(rounds?|revisions?)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = revisions.exec(text))) {
    push(items, text, "revisions", "confirmed", `${m[1]} ${m[2]}`, m.index, m.index + m[0].length);
  }
  const payment = /\b(\d{1,3}%\s*(advance|upfront|on delivery|before launch)|full payment|milestone payments?|50-50)\b/gi;
  while ((m = payment.exec(text))) {
    push(items, text, "payment", "confirmed", `Payment terms: ${m[0]}`, m.index, m.index + m[0].length);
  }
}

function extractVague(text: string): VagueTerm[] {
  const out: VagueTerm[] = [];
  const seen = new Set<string>();
  for (const entry of VAGUE) {
    for (const term of entry.terms) {
      const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      const m = re.exec(text);
      if (!m) continue;
      const key = `${m.index}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        term: m[0],
        quote: m[0],
        span: { start: m.index, end: m.index + m[0].length },
        decision: entry.decision,
        question: entry.question,
      });
    }
  }
  return out.sort((a, b) => a.span.start - b.span.start);
}

export function computeGaps(items: Item[]): Gap[] {
  return GAP_FIELDS.map((g) => {
    const hit = items.find((i) => i.field === g.field);
    if (!hit) return { field: g.field, label: g.label, state: "open" as const };
    return {
      field: g.field,
      label: g.label,
      state: hit.state === "unclear" ? ("unclear" as const) : ("answered" as const),
      itemId: hit.id,
    };
  });
}

export function runRules(text: string): { items: Item[]; vagueTerms: VagueTerm[]; gaps: Gap[] } {
  const items: Item[] = [];
  extractPages(text, items);
  extractDeadline(text, items);
  extractMoney(text, items);
  extractFeatures(text, items);
  extractContent(text, items);
  extractTerms(text, items);
  const vagueTerms = extractVague(text);
  const deduped = dedupe(items);
  return { items: deduped, vagueTerms, gaps: computeGaps(deduped) };
}

export function dedupe(items: Item[]): Item[] {
  const out: Item[] = [];
  for (const item of items) {
    const clash = out.find(
      (o) => o.field === item.field && o.span && item.span &&
        Math.min(o.span.end, item.span.end) > Math.max(o.span.start, item.span.start),
    );
    if (!clash) out.push(item);
  }
  return out;
}

export { MONTHS };
