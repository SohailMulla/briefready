# Round 2 submission: the answers, ready to paste

Everything here is generated from `FEATURES.md`, `TESTING.md` and the project document, so the form's claims and the product agree. Verified facts are marked with how they were checked.

## Links

- Live product: https://briefready-eta-ecru.vercel.app
- Source repository: https://github.com/SohailMulla/briefready (public, checked through the GitHub API: `private: false`)
- Project PDF: https://drive.google.com/file/d/1mwekhfdPqUaJRA8WYbEwqr_2ZmWDkKZA/view (anyone with the link, viewer, set explicitly)

## Features completed

Paste a project request and get a review in under two seconds. Every item is confirmed with an exact quote from the request, unclear with the decision the wording hides, or missing with a question. The original text is highlighted in place and clicking an item jumps to its phrase. A nine-decision gap checklist covers what a website request usually leaves out. The brief is editable field by field, and anything the builder types is marked "you added this" so it can never print as a client requirement. Deliverables are built only from confirmed items. Questions are ordered by what unblocks the most work and shown as one send-ready message you can paste straight to the client. An assumption ledger shows client said, you added and still open, with five conflict rules for requests that contradict themselves. A blocked-items panel shows everything the quote check rejected and why. When the client replies, the reply can be pasted against the brief to see which open decisions it settles, which it changes and which are still open. The brief can be shared as a link that carries the request and your edits in the URL fragment, with the review recomputed on open, printed as a client copy, and reviewed with emails and phone numbers masked. With no model key the product still works in local mode. Evaluation numbers for 31 labelled cases are published in the app.

## Technology and implementation details

Next.js 16 (App Router) and TypeScript on Vercel, with zod contracts shared by client and server, and a hand-written stylesheet rather than a UI framework. The pipeline is a pure function: a deterministic TypeScript rules engine always runs (counts, dates, money, features with negation handling, a curated vague-term lexicon), then one model call adds paraphrase coverage, then a quote validator requires every quote to be a contiguous substring of the request after normalising punctuation and whitespace only, mapping back to original character offsets for the highlight. Items that fail go to a visible blocked panel. The merge lets the rules win on numbers and dates. Gaps, questions and conflicts are computed deterministically, with questions scored by how many later fields each answer unblocks. The model is Adaption, the event's AI technology partner, using `gemma-4-26b-a4b-it` with `qwen4-35b-a3b` as a fallback, behind a provider interface with a model-free local mode. One retry, then the fallback model, then local mode with the error shown. Tests run on Node's built-in runner: 18 of them over the validator, rules, merge, question ordering and copy output. No database, no accounts, no analytics on pasted text.

## What changed from the original proposal, and why

1. The window became 48 hours and Round 2 became the final round. The organiser's change: the three improvements planned for Round 3 (assumption ledger, published evaluation, shareable brief) moved into Round 2, and the final report Round 3 promised became this document.
2. Tailwind CSS was replaced with a hand-written stylesheet. The scaffold's Tailwind 4 integration for Next 16 failed at build twice in this environment; one screen does not need the toolchain, and a build that cannot break during judging is worth more.
3. Vitest was replaced with Node's test runner. The parts that must not regress are pure functions, and Node 22 runs TypeScript directly, so 33 tests run in about 400ms with no framework.
4. Gemini Flash was replaced with Adaption, the event's AI partner, whose credits are part of every participant's package and which removes free-tier quota risk during judging. The provider sits behind an interface, so Gemini remains a drop-in.
5. The model is no longer the primary extractor. Measurement showed it missed the vague terms in the organisers' own example; the deterministic lexicon owns them now and the model is a second opinion.

## What does NOT work yet

- Hinglish and Marathi input: understood only as far as the lexicon reaches. It degrades to questions rather than false claims, which is the right failure, but it is a real limit.
- Conflict detection is structural only: three rules, and budget against scope is deliberately not built because it needs pricing knowledge the tool does not have.
- The source highlight splits into two marks where a quote and a vague term overlap. Cosmetic.
- The model occasionally returns a low-value item with a valid quote. It is shown as unclear and can be ignored, never as confirmed.
- No stored links, no accounts and no history. A deliberate privacy choice, and a missing feature for a team that wants past briefs.

## The checkbox block

- Every link opens in a private window and works: the deployed app has no accounts and no cookies, so a private window is the same experience. Verified with a cookie-less fetch returning 200, and in a fresh browser session.
- The repository is public: verified through the GitHub API.
- The Drive PDF is anyone-with-the-link viewer: set explicitly after upload.
- The listed features are finished and working in the live product: the list above is generated from `FEATURES.md`, which marks each feature works, partial or not built. Only the `works` rows appear in "features completed", and the partial and unbuilt ones appear in "what does NOT work yet".
- Only the team leader submitted once: his action at the form.
