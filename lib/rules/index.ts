import type { FieldKey, Gap, Item, VagueTerm } from "../types.ts";
import { FEATURES, GAP_FIELDS, NEGATORS, NEGATORS_AFTER, VAGUE } from "./lexicon.ts";

const PAGE_WORDS = ["home", "about", "contact", "services", "products", "gallery", "blog", "faq", "pricing", "team", "portfolio", "menu", "reviews", "careers"];
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const WORD_NUM: Record<string, number> = { single: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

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

const FILLER = "(?:\\s+(?:the|a|an|any|our|its|all|those|these|of|this|that|for))*";

function hasNegation(text: string, index: number): boolean {
  const before = text.slice(Math.max(0, index - 40), index).toLowerCase().replace(/[\u2019\u02bc]/g, "'");
  if (NEGATORS.some((n) =>
    new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}${FILLER}\\s*[^a-z]*$`).test(before),
  )) return true;
  const after = text.slice(index, index + 40).toLowerCase().replace(/[\u2019\u02bc]/g, "'");
  return NEGATORS_AFTER.some((n) => new RegExp(`^[a-z ]{0,20}[^a-z]${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(after));
}

function cleanPageName(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:an?|the)\s+/i, "")
    .replace(/^page\s+for\s+/i, "")
    .replace(/[.,;]+$/, "")
    .trim();
}

/** A written page list, read as written: after "pages", a colon list or the next sentence. */
function readPageNames(text: string): { names: string[]; start: number; end: number } | null {
  const marker = /\bpages?\b/gi;
  let m: RegExpExecArray | null;
  while ((m = marker.exec(text))) {
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 200);
    let list = "";
    let offset = -1;
    const colon = /^[\s\w]{0,40}?[:\-\u2013]\s*([^.\n;]{3,160})/.exec(after);
    if (colon && /,|\band\b|&/i.test(colon[1])) {
      list = colon[1];
      offset = m.index + m[0].length + colon[0].indexOf(colon[1]);
    }
    if (!list) {
      const nextSentence = /^[^.\n]{0,90}\.\s*([A-Z][^.\n]{5,160})/.exec(after);
      if (nextSentence && /,|\band\b/i.test(nextSentence[1])) {
        list = nextSentence[1];
        offset = m.index + m[0].length + nextSentence[0].indexOf(nextSentence[1]);
      }
    }
    if (!list) continue;
    const names = list
      .split(/,|\band\b|&/i)
      .map(cleanPageName)
      .filter((n) => n.length > 1 && n.split(/\s+/).length <= 3 && !/^(?:skip|remove|drop|actually)\b/i.test(n));
    if (names.length < 2) continue;
    const tail = text.slice(offset + list.length, offset + list.length + 90);
    const dropped = [...tail.matchAll(/\b(?:skip|remove|drop|no)\s+(?:the\s+)?([a-z][\w ]{1,20})/gi)].map((r) => r[1].trim().toLowerCase());
    const kept = names.filter((n) => {
      if (dropped.some((d) => n.toLowerCase().includes(d) || d.includes(n.toLowerCase()))) return false;
      const at = text.toLowerCase().indexOf(n.toLowerCase(), offset);
      return at === -1 ? true : !hasNegation(text, at);
    });
    if (kept.length < 2) return null;
    return { names: kept, start: offset, end: offset + list.length };
  }
  return null;
}

function inQuestion(text: string, index: number): boolean {
  const before = Math.max(text.lastIndexOf(".", index - 1), text.lastIndexOf("\n", index - 1), text.lastIndexOf("!", index - 1), text.lastIndexOf("?", index - 1));
  const next = text.slice(index).search(/[.!?\n]/);
  if (next === -1) return false;
  return text[index + next] === "?";
}

function extractPages(text: string, items: Item[]) {
  const count = /(\d+|single|one|two|three|four|five|six|seven|eight|nine|ten|a few|some|several)\s+(?:web\s?)?pages?\b/gi;
  const counts: { raw: string; n?: number; vague: boolean; start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = count.exec(text))) {
    const raw = m[1].toLowerCase();
    const vagueCount = ["a few", "some", "several"].includes(raw);
    const n = /\d+/.test(raw) ? parseInt(raw, 10) : WORD_NUM[raw];
    counts.push({ raw, n, vague: vagueCount, start: m.index, end: m.index + m[0].length });
  }

  const written = readPageNames(text);
  if (written) {
    const count0 = counts[0];
    const label = count0 && !count0.vague
      ? `${count0.n} page${count0.n === 1 ? "" : "s"}${count0.n === written.names.length ? "" : ` stated, ${written.names.length} named`}: ${written.names.join(", ")}`
      : `Pages: ${written.names.join(", ")}`;
    push(items, text, "pages", "confirmed", label, written.start, written.end);
    return;
  }

  const hits: { word: string; start: number; end: number }[] = [];
  for (const w of PAGE_WORDS) {
    const m = new RegExp(`\\b${w}\\b`, "i").exec(text);
    if (m) hits.push({ word: w, start: m.index, end: m.index + m[0].length });
  }
  hits.sort((a, b) => a.start - b.start);
  const mentionsPages = /\bpages?\b/i.test(text);
  const listed = hits.length >= 2 && mentionsPages;
  const named: { word: string; start: number; end: number }[] = [];
  if (!listed) {
    for (const w of PAGE_WORDS) {
      const m = new RegExp(`\\b${w}\\s+pages?\\b`, "i").exec(text);
      if (m) named.push({ word: w, start: m.index, end: m.index + m[0].length });
    }
    named.sort((a, b) => a.start - b.start);
  }

  const first = counts[0];
  if (listed) {
    const names = hits.slice(0, 8).map((h) => h.word);
    const label = first && !first.vague
      ? `${first.n} page${first.n === 1 ? "" : "s"}${first.n === names.length ? "" : ` stated, ${names.length} named`}: ${names.join(", ")}`
      : `Pages: ${names.join(", ")}`;
    push(items, text, "pages", "confirmed", label, hits[0].start, hits[hits.length - 1].end);
    return;
  }
  if (named.length > 0) {
    const names = named.map((h) => h.word);
    const label = first && !first.vague && first.n
      ? `${first.n} page${first.n === 1 ? "" : "s"}: ${names.join(", ")}`
      : `Page named: ${names.join(", ")}`;
    push(items, text, "pages", "confirmed", label, named[0].start, named[named.length - 1].end);
    return;
  }
  for (const c of counts) {
    push(items, text, "pages", c.vague ? "unclear" : "confirmed",
      c.vague ? `Page count stated only as "${c.raw}"` : `${c.n} page${c.n === 1 ? "" : "s"}`,
      c.start, c.end,
      c.vague ? { decision: "how many pages, and which ones" } : undefined);
  }
}

function insideContent(items: Item[], start: number, end: number): boolean {
  return items.some((i) => i.field === "content" && i.span && start >= i.span.start && end <= i.span.end);
}

const LAUNCH_CUE = /\b(by|before|launch|live|deliver|deadline|go live|need it|ready|start|due)\b/i;

function isHeaderLine(text: string, index: number): boolean {
  const lineStart = text.lastIndexOf("\n", index) + 1;
  return /^\s*(date|sent|from|to|subject)\s*:/i.test(text.slice(lineStart, index + 1));
}

function isPast(text: string, start: number, end: number): boolean {
  // Only a date with an explicit year can be in the past; "20 March" means the next one.
  const snippet = text.slice(Math.max(0, start - 6), end + 6);
  const m = snippet.match(/\b(20\d{2})\b/);
  if (!m) return false;
  return parseInt(m[1], 10) < new Date().getFullYear();
}

function extractDeadline(text: string, items: Item[]) {
  const abs = /\b(\d{1,2})\s*(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = abs.exec(text))) {
    if (insideContent(items, m.index, m.index + m[0].length)) continue;
    if (isHeaderLine(text, m.index) || isPast(text, m.index, m.index + m[0].length)) continue;
    if (!LAUNCH_CUE.test(text.slice(Math.max(0, m.index - 50), m.index + m[0].length + 30))) continue;
    push(items, text, "deadline", "confirmed", `Launch by ${m[1]} ${m[2]}`, m.index, m.index + m[0].length);
  }
  const abs2 = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})\b/gi;
  while ((m = abs2.exec(text))) {
    if (insideContent(items, m.index, m.index + m[0].length)) continue;
    if (insideContent(items, m.index, m.index + m[0].length)) continue;
    if (isHeaderLine(text, m.index) || isPast(text, m.index, m.index + m[0].length)) continue;
    if (!LAUNCH_CUE.test(text.slice(Math.max(0, m.index - 50), m.index + m[0].length + 30))) continue;
    push(items, text, "deadline", "confirmed", `Launch by ${m[1]} ${m[2]}`, m.index, m.index + m[0].length);
  }
  const event = /\b(?:before|by|until|till)\s+(?:the\s+)?(diwali|holi|eid|christmas|navratri|navaratri|ganesh chaturthi|ganpati|dussehra|dasara|rakhi|raksha bandhan|onam|pongal|baisakhi|new year|wedding season|shaadi season|monsoon|summer)\b/gi;
  while ((m = event.exec(text))) {
    push(items, text, "deadline", "unclear", `Deadline tied to ${m[1]}, no date`, m.index, m.index + m[0].length, {
      decision: "the calendar date behind that event",
    });
  }
  const rel = /\b(next|this|coming)\s+(week|month)\b|\bwithin\s+(\d+|two|three|four)\s+(days?|weeks?)\b|\bin\s+(\d+|two|three|four)\s+(days?|weeks?)\b|\bend of (the )?month\b|\bby month end\b|\bby\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/gi;
  while ((m = rel.exec(text))) {
    push(items, text, "deadline", "unclear", `Deadline stated as "${m[0]}"`, m.index, m.index + m[0].length, {
      decision: "the actual date",
    });
  }
}

function extractMoney(text: string, items: Item[]) {
  const money = /(?:₹|rs\.?|inr)\s?(\d+(?:,\d+)*(?:\.\d+)?)\s*(k|thousand|lakh|lac|l)?\b(?!\s*[-–]\s*\d)|\b(\d+(?:,\d+)*(?:\.\d+)?)\s*(k|thousand|lakh|lac)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = money.exec(text))) {
    const amount = m[1] ?? m[3];
    const unit = m[2] ?? m[4] ?? "";
    push(items, text, "budget", "confirmed", `Budget ${amount}${unit}`, m.index, m.index + m[0].length);
  }
  // A bare figure only counts as money when the sentence says it is the budget.
  const anchored = /\bbudget\b[^.\n\d]{0,24}(?:around\s+|about\s+|approx\.?\s*|approximately\s+|roughly\s+)?(?:₹|rs\.?|inr)?\s?(\d+(?:,\d+)*(?:\.\d+)?)\s*(k|thousand|lakh|lac|l)?\b(?!\s*(?:[-\u2013]\s*)?\d)(?!\s*(?:page|pages|week|weeks|day|days|round|rounds|%|percent))/gi;
  const corrected = /\b(?:actually|instead|correction|rather|make that|make it)\b[^.\n]{0,20}?(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|lakh|lac|l)?\b/gi;
  while ((m = corrected.exec(text))) {
    push(items, text, "budget", "confirmed", `Budget ${m[1]}${m[2] ?? ""}`, m.index, m.index + m[0].length);
  }
  while ((m = anchored.exec(text))) {
    const amount = m[1];
    const unit = m[2] ?? "";
    if (!unit && amount.replace(/[^\d]/g, "").length < 3) continue;
    push(items, text, "budget", "confirmed", `Budget ${amount}${unit}`, m.index, m.index + m[0].length);
  }
}

function extractFeatures(text: string, items: Item[]) {
  for (const entry of FEATURES) {
    const spans: { start: number; end: number }[] = [];
    for (const term of entry.terms) {
      const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        const start = m.index;
        const end = m.index + m[0].length;
        if (spans.some((sp) => Math.min(sp.end, end) > Math.max(sp.start, start))) continue;
        spans.push({ start, end });
        if (spans.length >= 3) break;
      }
    }
    const negatedSpans = spans.filter((sp) => hasNegation(text, sp.start));
    const use = negatedSpans.length > 0 ? negatedSpans : spans;
    for (const sp of use.slice(0, 3)) {
      if (inQuestion(text, sp.start)) continue;
      const negated = hasNegation(text, sp.start);
      push(items, text, entry.field, "confirmed",
        negated ? `No ${entry.label.charAt(0).toLowerCase()}${entry.label.slice(1)}` : entry.label,
        sp.start, sp.end);
    }
  }
}

const CONTENT_DATE = /\b\d{1,2}\s*(?:st|nd|rd|th)?\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?\b|\bby\s+(?:the\s+)?(?:end\s+of\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i;
const CONTENT_DEFERRED = /\b(later|soon|after|once|when|eventually|baad|shortly)\b/i;
const CONTENT_AUTHORED = /^(write|supply|prepare|handle|take care of)$/i;

function extractContent(text: string, items: Item[]) {
  const promises = /\b(?:i|we|he|she|they|client|the client)(?:'ll| will| would)\s+(send|share|provide|give|write|supply|prepare|handle|take care of)\b[^.!?\n]{0,60}/gi;
  let m: RegExpExecArray | null;
  while ((m = promises.exec(text))) {
    const span = m[0];
    const dated = CONTENT_DATE.test(span);
    const deferred = CONTENT_DEFERRED.test(span);
    const authored = CONTENT_AUTHORED.test(m[1]) && !deferred;
    if (dated || authored) {
      push(items, text, "content", "confirmed",
        dated ? "Client supplies content by a stated date" : "Client writes the content",
        m.index, m.index + span.length, { decision: "whether launch waits if it arrives late" });
    } else {
      push(items, text, "content", "unclear", "Client supplies content, timing unstated", m.index, m.index + span.length, {
        decision: "when the content arrives, and whether launch waits for it",
      });
    }
  }
  // Content that already exists is a settled answer, not an open question.
  const ready = /\b(?:photos?|images?|pictures?|content|text|copy|logo|videos?)\b[^.!?\n]{0,16}\b(?:(?:is|are)\s+)?ready\b|\bwe (?:already )?have (?:the )?(?:photos?|images?|content|text|copy|logo)\b/gi;
  while ((m = ready.exec(text))) {
    push(items, text, "content", "confirmed", "Content already ready", m.index, m.index + m[0].length);
  }
}

function extractTerms(text: string, items: Item[]) {
  const revisions = /\b(\d+|one|two|three|unlimited)\s+(rounds?|revisions?)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = revisions.exec(text))) {
    push(items, text, "revisions", "confirmed", `${m[1]} ${m[2]}`, m.index, m.index + m[0].length);
  }
  const payment = /\b(\d{1,3}%\s*(advance|upfront|on delivery|before launch)|full payment|milestone payments?|50-50)\b/gi;
  const terms: { text: string; start: number; end: number }[] = [];
  while ((m = payment.exec(text))) terms.push({ text: m[0], start: m.index, end: m.index + m[0].length });
  if (terms.length > 0) {
    push(items, text, "payment", "confirmed",
      `Payment terms: ${terms.map((t) => t.text).join(" and ")}`,
      terms[0].start, terms[terms.length - 1].end);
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
        field: entry.field,
      });
    }
  }
  // A reference site and a hedged figure are gaps even when the wording is not in the list.
  const ref = /\blike\s+[\w-]+\.(?:com|in|co|net|org|io|shop|store|app|ai)\b/gi;
  const refEntry = VAGUE.find((e) => e.field === "features" && e.terms.includes("like this site"))!;
  const hedge = /\b(?:around|about|approx\.?|approximately|roughly|up to|max(?:imum)?|not more than)\s*(?:₹|rs\.?|inr)?\s?(\d[\d.,]*)\s*(?:k|thousand|lakh|lac|l)?\b/gi;
  const budgetEntry = VAGUE.find((e) => e.field === "budget")!;
  for (const [re, entry] of [[ref, refEntry], [hedge, budgetEntry]] as const) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      if (seen.has(`${m.index}`)) continue;
      seen.add(`${m.index}`);
      out.push({
        term: m[0],
        quote: m[0],
        span: { start: m.index, end: m.index + m[0].length },
        decision: entry.decision,
        question: entry.question,
        field: entry.field,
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
  extractContent(text, items);
  extractDeadline(text, items);
  extractMoney(text, items);
  extractFeatures(text, items);
  extractTerms(text, items);
  const vagueTerms = extractVague(text);
  const deduped = labelMatchesQuote(dedupe(items), text);
  return { items: deduped, vagueTerms, gaps: computeGaps(deduped) };
}

export function dedupe(items: Item[]): Item[] {
  const out: Item[] = [];
  for (const item of items) {
    const key = item.label.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
    const clash = out.find(
      (o) =>
        (o.field === item.field && o.span && item.span &&
          Math.min(o.span.end, item.span.end) > Math.max(o.span.start, item.span.start)) ||
        (o.field === item.field && o.label.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim() === key),
    );
    if (!clash) out.push(item);
  }
  return out;
}

const STOPWORDS = new Set(["the", "and", "with", "from", "this", "that", "your", "you", "for", "into", "have", "has", "are", "was", "not", "all", "any", "can", "will", "would"]);
/** Words a label may use without the quote containing them: they describe the finding, not the request. */
const LABEL_WORDS = new Set([
  "page", "pages", "budget", "launch", "payment", "terms", "client", "supplies", "stated", "named",
  "date", "round", "rounds", "revision", "revisions", "content", "text", "photos", "hosting", "domain",
  "live", "already", "ready", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
]);

/** A label may not assert a word that neither the quote nor the request contains. */
function labelMatchesQuote(items: Item[], text: string): Item[] {
  const request = text.toLowerCase();
  return items.map((item) => {
    if (!item.quote || item.state !== "confirmed") return item;
    const quote = item.quote.toLowerCase();
    const extra = item.label
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3 && !STOPWORDS.has(w) && !LABEL_WORDS.has(w) && !quote.includes(w) && !request.includes(w));
    if (extra.length === 0) return item;
    const quoted = item.quote.charAt(0).toUpperCase() + item.quote.slice(1);
    const fallback = /^no\b/i.test(item.label) ? `No ${quoted.charAt(0).toLowerCase()}${quoted.slice(1)}` : quoted;
    return { ...item, label: fallback };
  });
}

export { MONTHS };
