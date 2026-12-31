# Architecture

## Shape

One Next.js app, one server route, no database.

```
app/
  page.tsx                the review screen (client component)
  eval/page.tsx           published numbers, server rendered from results.json
  api/review/route.ts     the only server code
components/               source highlighting, review, gaps, brief, questions, ledger
lib/
  types.ts                the data model, no dependencies
  schema.ts               zod contracts for the request and the model response
  validate.ts             normalisation with an offset map, quote verification
  merge.ts                rules + model precedence and dedupe
  rules/                  the deterministic extractors and the lexicons
  questions.ts            question templates and the priority formula
  prompts.ts              the one extraction prompt
  provider.ts             provider interface, retry, fallback, local mode
  pipeline.ts             the whole review, in one pure function
  copy.ts                 the message and markdown outputs
  compare.ts              the reply-against-brief comparison, pure and model-free
eval/                     cases, runner, results
tests/                    node:test
```

## The pipeline

`buildReview(text, modelItems | null, meta)` is pure. It runs the rules, merges the model's items, recomputes the gaps, detects conflicts and builds the questions. That purity is why the tests can cover the behaviour that matters without mocking a network.

## Quote validation

1. Normalise the request: NFKC, unify curly quotes and dashes, collapse whitespace, casefold. Keep a map from every normalised character to its original offset.
2. Normalise the quote the same way and require it to be a contiguous substring.
3. Map start and end back to original offsets. The highlighted text is always the client's own characters.
4. On a miss, one repair: strip surrounding quotes or a leading/trailing ellipsis, collapse whitespace. Still a miss means the item is dropped into `removed` with the reason.
5. Never correct silently. The `removed` panel is the honest record of what the model tried to claim.

## Merge

- Rules items are always kept.
- A model item whose quote fails is dropped into `removed`.
- Same field, overlapping span, and the rules already have it: the rules win.
- `pages`, `budget` and `deadline`: if the rules have a quoted value, the model cannot override it.
- Everything else is sorted by position and deduped.

## Questions

Each open or unclear field scores `3 × (fields it unblocks) + 2 if it blocks the launch + 1 if it appears in a conflict`. Base order, which the formula reproduces: deadline, content, pages, features, integrations, definition of done, revisions, payment, hosting, budget. Five are shown by default, the rest behind a disclosure.

## Provider

```ts
interface Extractor { name: string; model: string; extract(text: string): Promise<ModelItem[]>; }
```

One call, `temperature 0.1`, JSON response format, 9-second timeout per attempt, one retry, then a second model, then local mode. A 200 response with empty content is treated as a failure, because a reasoning model will spend its whole budget on reasoning and return `content: null` while reporting success.

## Failure behaviour

| Failure | What the user sees |
|---|---|
| No API key | Local mode banner, rules-only review, everything else identical |
| Provider 5xx | One retry, then a second model, then local mode with the error in the banner |
| Provider timeout | Same path as above |
| Model returns invalid JSON | Local mode |
| Model returns items with bad quotes | Items appear in the blocked panel, review still renders |
| Input over 8,000 characters | Rejected with a message, before any model call |
| Too many requests from one IP | 429 with a plain message |

## Privacy

- The pasted text is never logged and never stored.
- The server route holds the key; the browser never sees it.
- Redaction runs in the browser, so masked text is what reaches the server.
- Sharing uses the URL fragment, which browsers do not send to servers.
