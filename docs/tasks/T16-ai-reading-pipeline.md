# T16: AI reading pipeline and fallback

Milestone: M2 · Type: build · Depends on: T04, T15

## What to build
A requested read uses the Worker for eligible pages. Validate proposed habits against the current entry and use the on-device result if the route fails.

## Blocks
Timeouts, Retry, Structured output, Output guardrails, Prompt injection, Evals, Budget caps, Non-determinism

## Done when
- [ ] Only a requested read of an eligible page can send journal text. Exclude safety-flagged pages from both the current read and prior context.
- [ ] The 6,000-character cap is shown before the call; longer text is not silently truncated, and the person can read the on-device result instead.
- [ ] The browser limits a read to 40 seconds. The Worker limits primary and backup calls to 18 seconds each.
- [ ] Validate the JSON schema and verify each quote against the current page. Accept an empty habits array and fall back when all returned items are invalid.
- [ ] Planted instructions in the entry cannot change the app's actions or reveal private data; a fixture proves it.
- [ ] Use valid AI results directly. If the route fails, show the on-device reading.
- [ ] Explain safety stops, local fallback and unavailable service. Preserve the ability to save.
- [ ] A small eval set runs as a test with facts the answer must contain; tests assert facts, never exact wording.
- [ ] Send up to 6,000 characters from the current page, up to 14 prior pages totaling at most 6,000 characters, and up to 40 known habits. Keep the Numes key on the Worker.

## How to test
- Code tests: schema, quote verification, empty results, caps, timeout, injection fixture and fallback.
- App test: mock success, malformed answers, authentication failure, safety exclusions and local fallback.
- Playwright: AI success and failure with an intercepted route.
- By hand: the failure state is calm and the on-device result is still usable.

## Design
docs/design/screens/reading.html. Reuse the proposal card, source quote and reader-status chip; add the AI states.

## Needs from you
T14 (optional, only for a real-provider check)
