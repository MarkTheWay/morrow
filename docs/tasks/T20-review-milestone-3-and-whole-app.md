# T20: Review milestone 3 and the whole app

Milestone: M3 · Type: review · Depends on: T18, T19

## What to build
A fresh reviewer checks the test against the plan and checks the whole first version against the brief: privacy, safety, arithmetic, trial, AI-off default, export/delete and the visual system.

## Done when
- [ ] Every rule in CLAUDE.md's "Rules every change follows" holds for this milestone's work and for the app as a whole.
- [ ] (Screens) Every screen in docs/design.md was opened in a real browser at phone and desktop width: nothing overflows, overlaps or is cut off, the text is readable, the next action is clear, and empty, loading and error states show.
- [ ] The whole-app pass confirms: AI is off on a fresh install; the key is absent from exports; a gap never reads as failure; safety stops the future and shows real resources; the trial starts at sign-up; free features survive expiry; sample data never enters real arithmetic.
- [ ] Try to break the seven-day test: change the device date, edit an entry mid-test, delete the journal mid-test, start a second test.
- [ ] Every finding is written as a failing test and a new task; the reviewer fixes nothing.

## How to test
- Run `npm run check` and read the last lines.
- Walk every screen at 1440 and 390.

## Needs from you
None
