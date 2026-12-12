# T17: Review milestone 2

Milestone: M2 · Type: review · Depends on: T15, T16

## What to build
Review the AI reader for privacy, user-initiated reads, quote integrity and fallback behavior.

## Blocks
Non-determinism

## Done when
- [ ] [Non-determinism] Tests of AI features assert facts that must hold, never the exact wording.
- [ ] Every rule in CLAUDE.md's "Rules every change follows" holds for this milestone's work.
- [ ] (Screens) Each AI screen was opened in a real browser at phone and desktop width: nothing overflows, the failure states are readable, and the next action is clear.
- [ ] Verify typing alone sends no journal text. Check that flagged pages stay local, simulate a malformed answer, invented quote and timeout, and inspect exports for leaked credentials.
- [ ] Every finding is written as a failing test and a new task; the reviewer fixes nothing.

## How to test
- Run `npm run check` and read the last lines.
- Use the app with a mocked provider and with the real provider if T14 is done.

## Needs from you
None
