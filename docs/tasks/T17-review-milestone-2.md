# T17: Review milestone 2

Milestone: M2 · Type: review · Depends on: T15, T16

## What to build
A fresh reviewer checks the AI reader against the privacy, consent, quote-integrity and fallback rules, and tries to make it leak or invent a source.

## Blocks
Non-determinism

## Done when
- [ ] [Non-determinism] Tests of AI features assert facts that must hold, never the exact wording.
- [ ] Every rule in CLAUDE.md's "Rules every change follows" holds for this milestone's work.
- [ ] (Screens) Each AI screen was opened in a real browser at phone and desktop width: nothing overflows, the failure states are readable, and the next action is clear.
- [ ] Try to break it: turn AI on, mark an entry local-only, read it and confirm no request leaves; change the model and confirm consent is required again; feed a malformed answer and an invented quote; make the endpoint hang; export and search for the key.
- [ ] Every finding is written as a failing test and a new task; the reviewer fixes nothing.

## How to test
- Run `npm run check` and read the last lines.
- Use the app with a mocked provider and with the real provider if T14 is done.

## Needs from you
None
