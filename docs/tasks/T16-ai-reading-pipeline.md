# T16: AI reading pipeline and fallback

Milestone: M2 · Type: build · Depends on: T04, T15

## What to build
When the AI reader is on and consented, a read sends at most 6,000 characters to the provider, checks the answer against a schema and the exact entry text, allows one repair, and falls back to the on-device result without forcing a rewrite.

## Blocks
Timeouts, Retry, Structured output, Output guardrails, Prompt injection, Evals, Budget caps, Non-determinism

## Done when
- [ ] The AI pass runs only when enabled, consented, the entry is not local-only and safety has not flagged it; the screen shows which reader produced each proposal.
- [ ] The 6,000-character cap is shown before the call; longer text is not silently truncated, and the person can read the on-device result instead.
- [ ] Every outside call has a 20-second timeout; transient failures retry once with a growing wait; auth, bad-model and CORS errors do not retry.
- [ ] The answer must be JSON matching the proposal schema; quotes must be contiguous substrings of the entry; invalid items are discarded; one repair request is allowed, then the pattern result is used.
- [ ] Planted instructions in the entry cannot change the app's actions or reveal private data; a fixture proves it.
- [ ] The merge keeps the pattern result when both readers find the same habit on the same day; AI may add habits and details.
- [ ] The reading screen shows used, skipped, local-only, unavailable and CORS failure states, and saving still works in every one.
- [ ] A small eval set runs as a test with facts the answer must contain; tests assert facts, never exact wording.
- [ ] One read is capped at 6,000 characters and the cap is visible; no app-owned key exists.

## How to test
- Code tests: schema, quote verification, repair, merge, cap, timeout, retry policy, injection fixture, eval facts.
- App test: mocked success, malformed answer, 401, CORS failure, local-only, safety-flagged, fallback.
- Playwright: AI success and failure with an intercepted route.
- By hand: the failure state is calm and the on-device result is still usable.

## Design
docs/design/screens/reading.html. Reuse the proposal card, source quote and reader-status chip; add the AI states.

## Needs from you
T14 (optional, only for a real-provider check)
