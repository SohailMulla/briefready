# Features: what works, what is partial, what is not built

This file exists so that the submission form's "features completed" list and its "what does NOT work yet" answer are generated from one honest source. A feature is `works` only if it is finished and working in the live product.

## Works

- Paste a request and get a review in under 2 seconds in full mode, under 300ms in local mode.
- Confirmed items, each carrying a quote that is an exact substring of the request.
- Unclear items, each naming the decision the wording hides.
- Missing items, each with a question.
- The original text highlighted in place, with click-to-source.
- The nine-decision gap checklist.
- An editable brief, with anything the builder types marked "you added this" and kept out of the client-facing text.
- Deliverables checklist built only from confirmed items.
- Prioritised questions, five by default, shown as one send-ready message you can paste to the client or copy.
- Reply check: paste the client's reply and see which open decisions it settles, which it changes (with both quotes shown), and which are still open. Deterministic, no model call, and it never edits the brief itself.
- Assumption ledger: client said, you added, still open.
- Conflict detection, five structural rules: a launch date within a week of payment or login work, content promised after the launch date, a stated date beside "no rush", a one page request that also asks for login or a dashboard, and a direct positive/negative contradiction.
- Blocked-items panel: every item the quote check rejected, with its reason.
- Share link that carries the brief in the URL fragment.
- Print view for a client-facing copy: two pages for a full review, with the internal panels (gap checklist, vague wording, ledger, blocked items) excluded.
- Redaction of emails and phone numbers, on by default.
- Local mode with no key, with a visible banner and the reason.
- Rate limiting and an 8,000-character cap.
- Published evaluation at /eval, generated from 34 labelled cases.

## Partial

- Conflict detection: five structural rules ship and the sample exercises one. Budget versus scope is deliberately not built.
- Hinglish and Marathi input: understood only as far as the lexicon reaches. It degrades to questions rather than false claims, which is the right failure, but it is a real limitation.
- The highlight splits into two marks where a quote and a vague term overlap. Cosmetic.
- The model occasionally returns a low-value item with a valid quote. Shown as unclear, never confirmed.

## Not built

- A server-stored shareable link with accounts. Deliberate: no database, no client data at rest.
- A client-facing intake link where the client answers the questions. That is the next product step and it needs storage.
- The reply check does not merge the reply into the brief automatically. It shows what changed and leaves the edit to you, because a silent overwrite of a client's own words is the failure this tool exists to prevent.
- PDF export from the app. The print stylesheet covers the same need without a PDF library.
- Multi-language interface. The lexicon is bilingual; the interface is English.
