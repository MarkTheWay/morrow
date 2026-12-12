# T20: Review milestone 3 and the whole app

Milestone: M3 · Type: review · Depends on: T18, T19

## What to build
Review the seven-day experiment and check privacy, safety, arithmetic, trial behavior, AI request boundaries, export/delete and the visual system.

## Done when
- [ ] Every rule in CLAUDE.md's "Rules every change follows" holds for this milestone's work and for the app as a whole.
- [ ] (Screens) Every screen in docs/design.md was opened in a real browser at phone and desktop width: nothing overflows, overlaps or is cut off, the text is readable, the next action is clear, and empty, loading and error states show.
- [ ] On a fresh install, typing sends no journal text. Exports omit credentials. Gaps never count as failures. Safety stops show real resources. The trial starts at sign-up, free features survive expiry and sample data stays isolated.
- [ ] Try to break the seven-day test: change the device date, edit an entry mid-test, delete the journal mid-test, start a second test.
- [ ] Every finding is written as a failing test and a new task; the reviewer fixes nothing.

## How to test
- Run `npm run check` and read the last lines.
- Walk every screen at 1440 and 390.

## Needs from you
None
