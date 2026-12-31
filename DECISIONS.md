# Decisions

Each entry: what was chosen, what was rejected, and why. Written for the reader who has to judge whether the choices were made or defaulted into.

## App: Next.js App Router with TypeScript

**Rejected:** a separate Express or FastAPI backend, or a static site with no server.

One route needs to hold a key and enforce a schema. Next.js gives that in the same repository that holds the screen, and this account has already deployed Next apps twice, so the deploy path is known rather than hoped for. A separate backend would be a second thing to deploy for one endpoint.

## No database, no accounts

**Rejected:** saved briefs, a user account, a history of past reviews.

The request often contains a client's name, budget and phone number. Storing it would create an obligation the product does not need to take on. Nothing is stored, which is also why the demo needs no login: the organisers' rule 31 asks for a product a reviewer can use without an account, and the honest way to satisfy that is to have no accounts.

## Hand-written CSS instead of Tailwind

**Rejected:** Tailwind CSS, which the Round 1 plan named.

The scaffold's Tailwind 4 integration for Next 16 failed at build in this environment twice: a turbopack rule pointing at a package that was not installed, and a plugin version mismatch. The app is one screen with a small design system. A 200-line stylesheet is smaller than the toolchain, has no build step, and cannot break a deploy at 2am. This is a change from the plan and it is disclosed here rather than quietly made.

## Node's test runner instead of Vitest

**Rejected:** Vitest, which the Round 1 plan named.

The parts that must not regress are pure functions: the validator, the rules, the merge, the question ordering. Node 22 runs TypeScript directly with type stripping, so `npm test` needs no test framework, no transform and no config. 29 tests, about 400ms, zero dependencies. If the suite grows into component tests, Vitest comes back.

## Deterministic rules engine, always on

**Rejected:** model-only extraction.

In a provider test on 30 December, the model missed "modern", "quickly" and "flexible" in the organisers' own example request, and marked a flexible budget as confirmed. A lexicon catches all three in microseconds and cannot invent. So the rules own anything pattern-shaped: counts, dates, money, negations, the vague lexicon. The model is a second opinion for paraphrase, never the only opinion.

## Adaption as the model provider

**Rejected:** Gemini Flash, which the Round 1 plan named.

Adaption is the event's AI technology partner, the credits are part of what every participant is given, its API is OpenAI-compatible with structured output, and it removes the free-tier quota risk during judging. Gemini remains a drop-in behind the same interface. Model choice was made by measurement, not by preference: `gemma-4-26b-a4b-it` answers in under a second and quotes exactly; `qwen4-35b-a3b` is the fallback and is richer but slower; `glm-5.3-flash` is a reasoning model that spent 3,000 tokens on reasoning and returned an empty answer, so it is excluded.

## Exact-substring quotes, not fuzzy matching

**Rejected:** semantic similarity, embeddings, or trusting the model's own confidence.

A paraphrase dressed as evidence is the failure mode this product exists to prevent. Character-level verification after normalising only punctuation and whitespace is strict, cheap and explainable. It also produces a useful artefact: the blocked-items panel, which shows what the model tried to claim.

## URL fragment for sharing

**Rejected:** a short link stored on a server.

A stored link needs a database and a deletion policy for client data. The fragment is not sent to any server, so the brief stays on the user's device and the colleague's. The cost is link length, which is acceptable for a one-page brief.

## Three conflict rules, not four

**Rejected:** a budget-versus-scope conflict rule.

That rule needs pricing knowledge the tool does not have, and a confident wrong warning about money is worse than no warning. The three that ship are structural: deadline versus scope, content arriving after launch, and a direct contradiction. The fourth is named here as deliberately excluded, which is itself part of the honesty claim.

## Local mode as a first-class state

**Rejected:** failing when the model is unavailable.

A demo that dies on a quota is not a demo, and a judge hitting a 502 should still see the product's argument. Local mode runs everything except paraphrase coverage, and says so in a banner with the reason. During testing the provider returned a 5xx about one request in ten, which is exactly the case this was built for.

## Redaction on by default

**Rejected:** off by default, or a server-side redaction step.

Client requests carry phone numbers and emails. Masking in the browser before anything leaves it is the only version that keeps the promise "nothing about your client leaves your machine unless you allow it". A server-side step would be too late.
