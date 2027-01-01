# Form answers, in the form's own order

State this matches: commit `1bbc07b`, deployed to production on 1 January 2027, evaluation and model-path run from the same commit.
If anything changes in the build after this, the three sections marked [STATE] below need re-reading before pasting.

## 1. Event

Select **BuildWithBold**.

## 2. Team name

```
sohailmulla901
```

## 3. Team leader full name

```
Sohail Siraj Mulla
```

## 4. Team leader email

```
sohailmulla901@gmail.com
```

## 5. Team members

```
Sohail Siraj Mulla, team leader and sole participating member. One of four seats used.
```

## 6. Link to the functioning project

```
https://briefready-eta-ecru.vercel.app
```

## 7. Source-code repository

```
https://github.com/SohailMulla/briefready
```

## 8. Google Drive link to the updated project PDF

```
https://drive.google.com/file/d/1mwekhfdPqUaJRA8WYbEwqr_2ZmWDkKZA/view
```

## 9. Features completed [STATE]

```
Paste a project request and get a review in under two seconds. Every item comes back in one of three states: confirmed, with the client's exact words quoted; unclear, with the decision the wording hides named; or missing, with a question attached. The original request is highlighted in place, with confirmed phrases in green and vague ones in amber, and clicking an item scrolls to its phrase. A ten-decision checklist covers what a website request usually leaves out: pages, features, integrations, content owner, deadline, definition of done, revisions, payment, hosting and domain, and budget. The brief is editable field by field, and anything the builder types is marked "you added this" so it can never print as a client requirement. Deliverables are built only from confirmed items. Questions are ordered by what unblocks the most work and shown as one send-ready message you can paste straight to the client, with the confirmed items echoed back so the client can correct you before you quote. An assumption ledger shows client said, you added and still open, with five conflict rules for requests that contradict themselves: a launch date within a week of payment or login work, content promised later than the launch, a stated date beside "no rush", a one-page request that also asks for a dashboard, and a direct contradiction. A blocked-items panel shows everything the quote check rejected and why, and says so plainly when nothing was rejected. When the client replies, the reply can be pasted against the brief to see which open decisions it settles, which it changes and which are still open, with the old and new wording shown side by side. The brief can be shared as a short link that carries the request and the edits in the URL fragment, with the review recomputed when the link opens, printed as a client-facing copy, and reviewed with emails and phone numbers masked in the browser. With no model key the product still works in local mode, with a visible banner. Evaluation numbers for 34 labelled cases are published inside the app, next to a separate run of the model path over ten of them.
```

## 10. Technology and implementation details

```
Next.js 16 (App Router) and TypeScript on Vercel, with zod contracts shared by client and server and a hand-written stylesheet rather than a UI framework. The pipeline is a pure function: a deterministic TypeScript rules engine always runs (counts, dates, money, features with negation handling, and a curated vague-term lexicon), then one model call adds paraphrase coverage, then a quote validator requires every quote to be a contiguous substring of the request after normalising punctuation and whitespace only, mapping back to original character offsets so the highlight is the client's own text. Items whose quote fails go to a visible blocked panel instead of being shown as requirements. The merge lets the rules engine win on numbers and dates, because it cannot hallucinate. Gaps, questions and conflicts are computed deterministically, with each question scored by how many later decisions its answer unblocks. The model is Adaption, the event's AI technology partner, using gemma-4-26b-a4b-it with qwen4-35b-a3b as a fallback, behind a provider interface that also has a model-free local mode. One retry, then the fallback model, then local mode with the error shown in the banner. Tests run on Node's built-in runner: 18 of them over the validator, the rules engine, the merge, question ordering and the copy output. There is no database, no account and no analytics on pasted text, which is also why the product needs no demo login.
```

## 11. What changed from your original proposal, and why

```
1. The window became 48 hours and Round 2 became the final round. That was the organiser's change. The three improvements planned for Round 3 (assumption ledger, published evaluation, shareable brief) moved into Round 2, and the final report that Round 3 promised became this project document.
2. Tailwind CSS was replaced with a hand-written stylesheet. The scaffold's Tailwind 4 integration for Next 16 failed at build twice in this environment. One screen does not need the toolchain, and a build that cannot break during judging is worth more than a utility framework.
3. Vitest was replaced with Node's built-in test runner. The parts that must not regress are pure functions, and Node 22 runs TypeScript directly, so 37 tests run in about 400 milliseconds with no framework and no configuration.
4. Gemini Flash was replaced with Adaption, the event's AI technology partner, whose credits are part of every participant's package and which removes free-tier quota risk during judging. The provider sits behind an interface, so Gemini remains a drop-in.
5. The model is no longer the primary extractor. Measurement showed it missed the vague terms in the organisers' own example request and marked a flexible budget as confirmed. The deterministic lexicon owns vague terms now, and the model is a second opinion for paraphrase.
```

## 12. What does NOT work yet [STATE]

```
1. Hinglish and Marathi input is understood only as far as the lexicon reaches. It degrades to questions rather than false claims, which is the right failure, but it is a real limit.
2. Conflict detection is structural only: five rules. Budget against scope is deliberately not built, because it needs pricing knowledge the tool does not have and a confident wrong warning about money is worse than none.
3. The model occasionally returns a low-value item with a valid quote. It is shown as unclear and can be ignored; it is never shown as confirmed.
4. Model latency occasionally reaches about ten seconds when the provider returns an error and the retry path runs. It always recovers, and local mode covers the case where it does not.
5. There are no stored links, no accounts and no history. That is a deliberate privacy choice, and also a missing feature for a team that wants to keep past briefs.
6. The interface is English only. The lexicon is bilingual, the interface is not.
7. The reply check does not merge the reply into the brief by itself. It shows what changed and leaves the edit to you, because silently overwriting a client's own words is the failure the product exists to prevent.
```

## 13. The checkbox block

Tick these only after the 1 January clean-browser check. What each one rests on:

- **Every link opens in a private window and works.** The app has no accounts and no cookies, so a private window is the same experience. Verified on 31 December with a cookie-less fetch and in a fresh browser profile; to be re-verified on 1 January morning.
- **The repository is public.** Verified through the GitHub API, `private: false`, on 31 December.
- **The Drive PDF is anyone with the link, viewer.** Set explicitly after upload. Re-verify on 1 January by opening the link in a private window.
- **The listed features are finished and working in the live product.** The features answer above is generated from `FEATURES.md`, which marks every feature works, partial or not built. Only works rows appear in that answer, and the partial and unbuilt ones appear in "what does NOT work yet".
- **Only the team leader submitted once.** His action at the form.
- **Declaration that the product is their own work.** True, with the AI tools disclosed above and in the repository.

## What would make these answers stale

- Any change to the rules engine or the lexicon after commit `59dcdf7` would move the published evaluation numbers, and section 9 and the PDF would need regenerating.
- Any change that removes or adds a feature would change section 9 and section 12 together.
- A new deployment that fails would leave the live link serving an older build; check the link itself, not the dashboard.
