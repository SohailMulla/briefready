import type { Review } from "./types.ts";

export const SAMPLE = `Hi, we need a modern website for our shop quickly. Home page, about us and contact page, and we want people to order on WhatsApp. I will send photos later. Budget is flexible.`;

export function questionsMessage(review: Review, limit = 5): string {
  const qs = review.questions.slice(0, limit).map((q) => q.text);
  if (qs.length === 0) return "Thanks, I have everything I need to start. I will send the brief today.";
  const seenFields = new Set<string>();
  const confirmed = review.items
    .filter((i) => i.state === "confirmed" && !seenFields.has(i.field) && Boolean(seenFields.add(i.field)))
    .map((i) => i.label.replace(/:\s*/g, " "))
    .map((i) => (i === i.toUpperCase() ? i : i.charAt(0).toLowerCase() + i.slice(1)))
    .slice(0, 3);
  const out: string[] = ["Hi, thanks for the details."];
  if (confirmed.length > 0) out.push("", `What I have so far: ${confirmed.join(", ")}.`);
  const WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];
  const lead = qs.length === 1 ? "One thing before I can price it:" : `${WORDS[qs.length] ?? qs.length} things before I can price it:`;
  out.push("", lead, "");
  for (const q of qs) out.push(`- ${q}`);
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
