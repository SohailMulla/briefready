import { test } from "node:test";
import assert from "node:assert/strict";
import { locateQuote, quotedText } from "../lib/validate.ts";
import { runRules } from "../lib/rules/index.ts";
import { mergeItems } from "../lib/merge.ts";
import { buildReview } from "../lib/pipeline.ts";
import { buildQuestions } from "../lib/questions.ts";
import { briefMarkdown, questionsMessage } from "../lib/copy.ts";

const SAMPLE =
  "Hi, we need a modern website for our shop quickly. Home page, about us and contact page, and we want people to order on WhatsApp. I will send photos later. Budget is flexible.";

test("validator accepts an exact quote", () => {
  const span = locateQuote(SAMPLE, "Home page, about us and contact page");
  assert.ok(span);
  assert.equal(quotedText(SAMPLE, span!), "Home page, about us and contact page");
});

test("validator tolerates punctuation and case differences", () => {
  assert.ok(locateQuote(SAMPLE, "home page, about us and contact page"));
  assert.ok(locateQuote(SAMPLE, "we want people to order on whatsapp"));
});

test("validator rejects a paraphrase", () => {
  assert.equal(locateQuote(SAMPLE, "home, about and contact pages"), null);
});

test("validator rejects a quote joined with an ellipsis", () => {
  assert.equal(locateQuote(SAMPLE, "quickly ... Home page"), null);
});

test("validator accepts a contiguous quote that spans a sentence boundary", () => {
  assert.ok(locateQuote(SAMPLE, "quickly. Home page"));
});

test("validator rejects an invented requirement", () => {
  assert.equal(locateQuote(SAMPLE, "we also need a contact form"), null);
});

test("rules find the vague terms the model missed", () => {
  const { vagueTerms } = runRules(SAMPLE);
  const terms = vagueTerms.map((v) => v.term.toLowerCase());
  assert.ok(terms.includes("modern"));
  assert.ok(terms.includes("quickly"));
  assert.ok(terms.includes("budget is flexible"));
});

test("rules read a page list as confirmed", () => {
  const { items } = runRules(SAMPLE);
  const pages = items.find((i) => i.field === "pages");
  assert.ok(pages);
  assert.equal(pages!.state, "confirmed");
  assert.match(pages!.quote!, /Home page/);
});

test("rules read a negation as a stated absence", () => {
  const { items } = runRules("We need a site for the shop, no payment gateway needed, contact page only.");
  const negated = items.find((i) => /^No online payments/i.test(i.label));
  assert.ok(negated, "expected the negated payment item");
});

test("merge drops a fabricated item into removed", () => {
  const rules = runRules(SAMPLE).items;
  const { items, removed } = mergeItems(SAMPLE, rules, [
    { field: "features", state: "confirmed", label: "Contact form", quote: "we also need a contact form" },
  ]);
  assert.equal(items.filter((i) => i.label === "Contact form").length, 0);
  assert.equal(removed.length, 1);
  assert.equal(removed[0].reason, "quote_not_found");
});

test("merge keeps a model item whose quote is real", () => {
  const rules = runRules(SAMPLE).items;
  const { items } = mergeItems(SAMPLE, rules, [
    { field: "features", state: "unclear", label: "modern", quote: "modern", decision: "visual direction" },
  ]);
  assert.ok(items.some((i) => i.label === "modern" && i.source === "model"));
});

test("merge lets the rules win on a number", () => {
  const text = "Need 5 pages, about us and contact and gallery and pricing and team.";
  const rules = runRules(text).items;
  const { items } = mergeItems(text, rules, [
    { field: "pages", state: "confirmed", label: "3 pages", quote: "5 pages" },
  ]);
  const pageItems = items.filter((i) => i.field === "pages" && i.state === "confirmed");
  assert.ok(pageItems.every((i) => !/3 pages/i.test(i.label)));
});

test("pipeline produces three states, questions and a mode", () => {
  const review = buildReview(SAMPLE, null, { mode: "local", startedAt: Date.now(), repairAttempted: false });
  assert.equal(review.meta.mode, "local");
  assert.ok(review.items.length > 0);
  assert.ok(review.gaps.some((g) => g.state === "open"));
  assert.ok(review.questions.length > 0);
  assert.equal(review.meta.counts.removed, 0);
});

test("questions do not repeat the same question twice", () => {
  const review = buildReview(SAMPLE, null, { mode: "local", startedAt: Date.now(), repairAttempted: false });
  const texts = review.questions.map((q) => q.text);
  assert.equal(new Set(texts).size, texts.length);
});

test("deadline and content questions come before budget", () => {
  const review = buildReview(SAMPLE, null, { mode: "local", startedAt: Date.now(), repairAttempted: false });
  const texts = review.questions.map((q) => q.text.toLowerCase());
  const deadline = texts.findIndex((t) => t.includes("what date"));
  const budget = texts.findIndex((t) => t.includes("budget range"));
  assert.ok(deadline >= 0 && budget >= 0);
  assert.ok(deadline < budget, "deadline should outrank budget");
});

test("the copied message carries the top questions and no markdown", () => {
  const review = buildReview(SAMPLE, null, { mode: "local", startedAt: Date.now(), repairAttempted: false });
  const message = questionsMessage(review);
  assert.match(message, /1\. /);
  assert.equal(message.includes("##"), false);
});

test("the markdown brief never prints a builder value as a client requirement", () => {
  const review = buildReview(SAMPLE, null, { mode: "local", startedAt: Date.now(), repairAttempted: false });
  const md = briefMarkdown(review, { budget: "50000" });
  assert.match(md, /Budget: 50000 \(you added this\)/);
  const confirmedSection = md.split("## Unclear")[0];
  assert.equal(confirmedSection.includes("50000"), false);
});

test("an empty input is rejected by the schema", async () => {
  const { ReviewRequest } = await import("../lib/schema.ts");
  const parsed = ReviewRequest.safeParse({ text: "" });
  assert.equal(parsed.success, false);
});
