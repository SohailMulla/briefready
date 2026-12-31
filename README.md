# BriefReady

A brief builder that refuses to guess. Paste a project request and get back what is **confirmed**, what is **unclear**, what is **missing**, and the questions to send the client. Every line either quotes the client or asks about it.

- Live: https://briefready-eta-ecru.vercel.app
- Evaluation numbers: https://briefready-eta-ecru.vercel.app/eval
- Project document (PDF): https://drive.google.com/file/d/1mwekhfdPqUaJRA8WYbEwqr_2ZmWDkKZA/view
- Built for BuildWithBold India 2026, Round 2 (31 Dec 2026 10:00 to 2 Jan 2027 10:00 IST). Round 2 is the final round.

## The problem

A client writes "build a modern website quickly". No page count, no feature list, no content owner, no date, no definition of done. The builder fills the gaps privately and the quote, the build and the expectation drift apart until one of them becomes a disagreement.

## The rule the product is built around

**If it cannot be quoted from the request, it is not claimed.**

That is enforced in code, not asked for in a prompt:

1. Every item must carry a quote.
2. The server checks the quote is a contiguous run of characters in the request, after normalising punctuation and whitespace only.
3. A quote that fails is demoted or dropped into a visible "blocked by the quote check" panel.
4. Where the rules engine and the model disagree on a number or a date, the quoted text wins.

## How it works

```
paste
  → rules engine (always runs)        counts, dates, money, features with negation, vague terms
  → model call (when configured)      paraphrase coverage, one call, fixed schema
  → quote validator                   exact substring or the item does not survive
  → merge                             rules win on numbers and dates, duplicates dropped
  → gaps                              the nine decisions a website request usually leaves open
  → questions                         ordered by how much work each answer unblocks
  → conflicts                         deadline versus scope, content after launch, contradictions
  → review                            one editable, copyable brief, plus a reply check
```

With no API key the product still works: local mode runs the rules engine alone and says so in a banner. A demo that dies when a quota runs out is not a demo.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
npm test               # 37 tests over the validator, rules, merge, questions and copy
npm run eval           # 34 labelled cases, writes eval/results.json
```

Environment: `ADAPTION_API_KEY` (optional), `ADAPTION_MODEL` (optional, defaults to `gemma-4-26b-a4b-it`). With neither set, the app runs in local mode.

## What is on screen

- The request, untouched, with confirmed phrases in green and vague ones in amber. Clicking an item scrolls to its phrase.
- Three states: confirmed (with the quote), unclear (with the decision the wording hides), missing (with a question).
- The nine-decision gap checklist.
- An editable brief. Anything you type into an open field is marked "you added this" and never prints as a client requirement.
- Prioritised questions, rendered as one send-ready message with the confirmed items echoed back.
- An assumption ledger: client said, you added, still open, plus the blocked-items panel.
- Share link (the brief travels in the URL fragment, nothing stored) and a print view for a client-facing copy.

## Privacy

No accounts, no database, no analytics on pasted text. The only server code is one route that calls the model with a fixed schema, an 8,000-character cap and a per-IP rate limit. Redaction is on by default: emails and phone numbers are masked in the browser before anything leaves it.

## Disclosures

- **AI tools.** An AI coding agent (Instinct) wrote code under the user's direction and reviewed diffs. The product also calls a hosted model at runtime (Adaption, an event partner) behind an interface that has a model-free local mode. See `PRE-WINDOW-PLANNING.md`.
- **Prior work.** The scaffold is `create-next-app` boilerplate. No application code from any earlier project is used. Planning and design were done before the window, which the rules allow; all code was written inside it.
- **Libraries.** Next.js, React, TypeScript, zod. Tests use Node's built-in runner. No UI framework: the stylesheet is hand-written.

## Plan against what shipped

| Round 1 plan | Status |
|---|---|
| Repository, Next.js scaffold, deploy pipeline | Shipped |
| Rules engine v1: dates, counts, negations, vague terms | Shipped |
| zod schema, one model call, quote validator, merge | Shipped |
| Three-state review with click-to-source | Shipped |
| Editable brief, builder-supplied labelling, checklist, questions, copy | Shipped |
| Local mode and redaction | Shipped |
| Assumption ledger with conflict detection (planned for Round 3) | Shipped, five conflict rules |
| 25-case evaluation set with published accuracy (planned for Round 3) | Shipped at `/eval`, 34 cases plus a separate model-path run |
| Shareable brief and print view (planned for Round 3) | Shipped, URL fragment plus print stylesheet |
| Real-request testing | Three real requests, see `TESTING.md` |

Round 1 planned a separate Round 3 for the last three. The organiser made Round 2 the final round, so they moved into the 48 hours.

## Documents

- `ARCHITECTURE.md`: how the pieces fit and why
- `DECISIONS.md`: every choice, with what was rejected
- `TESTING.md`: real-request testing, including what went wrong
- `FEATURES.md`: what works, what is partial, what is not built
- `PRE-WINDOW-PLANNING.md`: the disclosure of what existed before the window

## Demo

A two minute walkthrough: paste a request, read the three states, copy the message, check the client's reply.

**Demo video:** [Watch the walkthrough](https://drive.google.com/file/d/1hvWGBOkEx37nbav6hN-0UL7gbnYr5U1h/view?usp=sharing)
(1 min 52 s, narrated, captions burned in, no sign-in).

The app itself is the demo too. Paste the sample request and it runs end to end with no account and no setup.

