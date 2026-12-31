# Testing notes

Two kinds of testing: the labelled evaluation set (25 cases, numbers on `/eval`), and real requests from the person this tool was built for. This file records the second kind, including what went wrong.

Method: each request below is a real message the user sent, in his own words, on the day noted. They were run against the deployed app on 31 December 2026 in full mode (rules plus model), and the outputs compared with what a careful builder would need. Names and numbers are not present in these three, so nothing was redacted.

## 1. A gaming parlour site

Request, verbatim: "zyada tar light off kar k rake kaaam karege q ki gaming parlour hai toh us hisab se banao user ko problem na ho"

What it got right: it did not invent a page count, a date or a price, and it kept every question open. Ten questions came back, deadline and content first.

What it got wrong: the model returned one item, "lighting setup", as unclear, quoting a long run of the sentence. The request is about how the venue is used, not about a lighting feature. It was labelled unclear rather than confirmed, so nothing false was claimed, but it is noise.

What changed: nothing in the model path. This is the class of request the tool handles worst, because the requirement is implied by a described situation rather than stated. The honest position is that the tool asks questions here rather than producing a brief, and that is what it did.

## 2. Advance booking

Request, verbatim: "dono karo advance booking bhi q ki agar koi plan kar k ata hai or tab usko system available nhi hoga toh apna loss hai customer ka wapis chala jayega ye nhi hona chahiye"

What it got right: it caught "booking" as a confirmed feature, quoting the word, and left everything else open with a question.

What it got wrong: the actual decision in the message, whether a booking needs a deposit to be worth anything, was not surfaced. It is an inference the tool correctly refused to make, but a better question would have asked it directly.

What changed: the booking question stays as it is, because inventing a deposit requirement would be exactly the failure this product exists to prevent. Recorded as a limitation rather than fixed.

## 3. A portfolio rebuild

Request, verbatim: "bhai portfolio jo hai vo simple html pe itna sahi nhi rhega jab traffic ayega toh ek kaam kar usko react ya next js pe convert kar ek achaa premium website bnao ki customer attract ho"

What it got right: the model flagged "react ya next js pe convert kar" as an unclear tech-stack item and "premium" as an unclear design item, both with real quotes.

What it got wrong: "portfolio" was mapped to a Gallery feature. That is wrong. A portfolio is a page type, not a gallery component.

What changed: "portfolio" was removed from the gallery terms in the feature lexicon and stays a page word. That is the kind of fix real requests produce and the evaluation set did not.

## What the three together say

- The tool is built for English project requests. Hinglish input degrades to questions rather than to false claims, which is the designed failure, and it is still a limitation worth stating on the submission.
- Three additions to the vague-term lexicon came out of these runs: "kab tak" (by when), "kitna" (how much), and "accha"/"achha" (good, as a design word), plus "customer attract" as an audience phrase with no measurable target.
- Nothing was fabricated in any of the three: every confirmed item carried a quote that is in the request, and the validator blocked nothing because the model did not try to invent.

## Known limitations, stated plainly

- Hinglish and Marathi requests are understood only as far as the lexicon reaches.
- Where a quote and a vague term overlap, the source highlight splits into two marks. Cosmetic, not incorrect.
- The model occasionally returns a low-value item with a valid quote. It is shown as unclear, never as confirmed, and it can be ignored.
- The provider is a third party and returns a 5xx roughly one request in ten. The app retries once, tries a second model, then falls back to local mode with a visible banner.
