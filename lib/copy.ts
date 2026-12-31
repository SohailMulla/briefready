import type { Review } from "./types.ts";

export const SAMPLE = `Hi, we need a modern website for our shop quickly. Home page, about us and contact page, and we want people to order on WhatsApp. I will send photos later. Budget is flexible.`;

function lower(value: string): string {
  if (value === value.toUpperCase()) return value;
  return value.charAt(0).toLowerCase() + value.slice(1);
}

function joinList(parts: string[]): string {
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  // A clause that already contains "and" would read badly next to another one,
  // so those lists run on commas only.
  if (parts.some((p) => / and /.test(p))) return parts.join(", ");
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

function contentWords(value: string): Set<string> {
  return new Set(
    value
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3),
  );
}

/** The facts the client stated, said the way a person would say them back. */
export function statedFacts(review: Review): { site: string[]; commercial: string[] } {
  const contested = new Set<string>();
  for (const neg of review.items.filter((i) => i.state === "confirmed" && /^no /i.test(i.label))) {
    const stem = neg.label.toLowerCase().replace(/^no /, "").split(/\s+/).filter((w) => w.length > 3);
    if (review.items.some((i) => i.state === "confirmed" && i.field === neg.field && !/^no /i.test(i.label) && stem.some((w) => i.label.toLowerCase().includes(w)))) {
      contested.add(neg.field);
    }
  }
  const confirmed = review.items.filter((i) => i.state === "confirmed" && !contested.has(i.field));
  const first = (field: string) => confirmed.find((i) => i.field === field);
  const site: string[] = [];
  const commercial: string[] = [];
  const used = new Set<string>();

  const article = (text: string) => {
    const words = text.split(/\s+/);
    const plural = words.some((w) => w.endsWith("s") && !w.endsWith("ss"));
    if (plural) return text;
    return `${/^[aeiou]/.test(text) ? "an" : "a"} ${text}`;
  };

  const pages = first("pages");
  if (pages) {
    const label = pages.label;
    const mismatch = label.match(/^(\d+) pages? stated, \d+ named: (.+)$/);
    const listed = label.match(/^(?:(\d+) pages?|Pages|Page named):\s*(.+)$/);
    if (mismatch) site.push(`${mismatch[1]} pages (${mismatch[2].replace(/, ([^,]*)$/, " and $1")})`);
    else if (listed) {
      const names = listed[2].replace(/, ([^,]*)$/, " and $1");
      site.push(listed[1] ? `${listed[1]} pages (${names})` : `${names} pages`);
    } else site.push(lower(label));
    for (const w of contentWords(label)) used.add(w);
  }

  // Features and integrations share one list, so the same thing cannot be said twice.
  const scope = confirmed.filter((i) => i.field === "features" || i.field === "integrations");
  const seen = new Set<string>();
  const scopeClauses: string[] = [];
  for (const item of scope) {
    const text = lower(item.label);
    const key = text.replace(/[^a-z0-9 ]/g, "").trim();
    if (seen.has(key)) continue;
    if ([...contentWords(text)].some((w) => used.has(w))) continue;
    seen.add(key);
    scopeClauses.push(/^no /.test(text) ? text : article(text));
    for (const w of contentWords(text)) used.add(w);
  }
  if (scopeClauses.length > 0) site.push(joinList(scopeClauses));

  // What the client said about content: their own list when they named things.
  const contentItems = confirmed.filter((i) => i.field === "content");
  const generic = (label: string) => /client supplies content|client writes|content already ready/i.test(label);
  const namedContent = contentItems.filter((i) => !generic(i.label));
  if (namedContent.length > 0) {
    const labels = namedContent.map((i) => lower(i.label)).filter((l) => {
      const key = l.replace(/[^a-z0-9 ]/g, "").trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (labels.length > 0) site.push(joinList(labels.map((l) => (/^no /.test(l) ? l : article(l)))));
  } else {
    const content = contentItems[0];
    if (content) {
      const quote = content.quote ?? "";
      const date = quote.match(/\b(\d{1,2}\s*(?:st|nd|rd|th)?\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|\d{1,2}[\/. -]\d{1,2})\b/i);
      const mentions = quote.toLowerCase();
      const what = /photo|image|picture/.test(mentions) && /text|copy|content/.test(mentions)
        ? "the text and photos"
        : /photo|image|picture/.test(mentions)
          ? "the photos"
          : /text|copy/.test(mentions)
            ? "the text"
            : "the content";
      const ready = /already ready/i.test(content.label) || /\b(?:is|are)\s+ready\b|\bready\b/i.test(quote);
      if (ready) site.push(`${what} already in hand`);
      else if (/writes/i.test(content.label)) site.push(`you writing ${what}`);
      else if (date) site.push(`${what} from you by ${date[1]}`);
      else site.push(`${what} from you`);
    }
  }

  const deadline = first("deadline");
  if (deadline) {
    const date = deadline.label
      .replace(/^Launch by\s*/i, "")
      .replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/i, (mo) => mo.charAt(0).toUpperCase() + mo.slice(1).toLowerCase());
    site.push(`live by ${lower(date)}`);
  }

  const budget = first("budget");
  if (budget) {
    const quote = (budget.quote ?? "").toLowerCase();
    const hedged = /\b(around|about|approx|approximately|roughly|up to|not more than|max)\b/.test(quote);
    const amount = lower(budget.label.replace(/^Budget\s*/i, ""))
      .replace(/(\d)\s*(k|thousand|lakh|lac|l)\b/i, "$1 $2")
      .replace(/\b(\d)\s*k\b/i, "$1k");
    commercial.push(`a budget of ${hedged ? "around " : ""}${amount}`);
  }

  const revisions = first("revisions");
  if (revisions) {
    const text = lower(revisions.label);
    commercial.push(/revision/i.test(text) ? text : `${text} of revisions`);
  }

  const payment = first("payment");
  if (payment) commercial.push(lower(payment.label.replace(/^Payment terms:\s*/i, "")));

  const hosting = first("hosting_domain");
  if (hosting) {
    commercial.push(/already|have|with us/i.test(hosting.quote ?? "") ? "the domain and hosting already in place" : "the domain and hosting");
  }

  return { site: dedupeClauses(site), commercial: dedupeClauses(commercial) };
}

function dedupeClauses(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const clause of list) {
    const k = clause.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(clause);
  }
  return out;
}

export function questionsMessage(review: Review, limit = 5): string {
  const seen = new Set<string>();
  const questions: string[] = [];
  for (const q of review.questions) {
    const k = q.text.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
    if (seen.has(k)) continue;
    seen.add(k);
    questions.push(q.text);
    if (questions.length === limit) break;
  }
  if (questions.length === 0) return "Thanks, I have everything I need to start. I will send the brief today.";

  const { site, commercial } = statedFacts(review);
  const out: string[] = ["Hi, thanks for the details."];
  if (site.length > 0) out.push("", `So far I have ${joinList(site)}.`);
  if (commercial.length > 0) out.push("", `On the commercial side: ${joinList(commercial)}.`);

  const WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];
  const lead = questions.length === 1 ? "One thing before I can price it:" : `${WORDS[questions.length] ?? questions.length} things before I can price it:`;
  out.push("", lead, "");
  for (const q of questions) out.push(`- ${q}`);
  out.push("", "Once I have these I will send a written brief with the scope, the price and a date.");
  return out.join("\n");
}

export function briefMarkdown(review: Review, fields: Record<string, string>): string {
  const confirmed = review.items.filter((i) => i.state === "confirmed");
  const unclear = review.items.filter((i) => i.state === "unclear");
  const open = review.gaps.filter((g) => g.state !== "answered");

  const out: string[] = [];
  out.push("# Brief", "");
  out.push("## Confirmed");
  if (confirmed.length === 0) out.push("- Nothing is confirmed yet.");
  for (const i of confirmed) out.push(`- ${i.label} — "${i.quote}"`);
  out.push("", "## Unclear");
  if (unclear.length === 0) out.push("- Nothing unclear.");
  for (const i of unclear) out.push(`- ${i.label} — "${i.quote}"${i.decision ? ` (needs: ${i.decision})` : ""}`);
  out.push("", "## To be confirmed");
  if (open.length === 0) out.push("- Nothing open.");
  for (const g of open) {
    const value = fields[g.field];
    out.push(value ? `- ${g.label}: ${value} (you added this)` : `- ${g.label}: to be confirmed`);
  }
  out.push("", "## Deliverables");
  if (confirmed.length === 0) out.push("- None yet. Confirm scope first.");
  for (const i of confirmed) out.push(`- [ ] ${i.label}`);
  out.push("", "## Questions for the client");
  review.questions.slice(0, 5).forEach((q, i) => out.push(`${i + 1}. ${q.text}`));
  return out.join("\n");
}

export function plainSummary(review: Review): string {
  const c = review.items.filter((i) => i.state === "confirmed").length;
  const u = review.items.filter((i) => i.state === "unclear").length;
  const m = review.gaps.filter((g) => g.state === "open").length;
  return `${c} confirmed, ${u} unclear, ${m} still open`;
}
