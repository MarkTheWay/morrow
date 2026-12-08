# T13: Review milestone 1

Milestone: M1 · Type: review · Depends on: T01, T02, T03, T04, T05, T06, T07, T08, T09, T10, T11, T12

## What to build
A fresh reviewer checks the spine against docs/plan.md, docs/design.md and every rule in CLAUDE.md, and tries to break the private-data, safety and paywall paths.

## Blocks
Data modeling, PII minimization

## Done when
- [ ] [Data modeling] Each kind of thing is stored once, related things are linked, and no fact is kept in two places that can disagree.
- [ ] [PII minimization] Every personal field the app collects is used by a feature in the plan. Nothing is collected just in case.
- [ ] Every rule in CLAUDE.md's "Rules every change follows" holds for this milestone's work.
- [ ] (Screens) Each screen this milestone built was opened in a real browser at phone and desktop width: nothing overflows, overlaps or is cut off, the text is readable, the next action is clear, and empty, loading and error states show.
- [ ] Try to break it: edit a saved entry and confirm no old quote survives; fill storage; trigger safety and save without analysis; expire the trial and confirm free features still work; delete everything and confirm no `morrow.*` key remains; search an export for the word `key` and for sample text.
- [ ] Every finding is written as a failing test and a new task; the reviewer fixes nothing.

## How to test
- Run `npm run check` and read the last lines.
- Use the app at 1440 and 390 as the six checks above describe.

## Needs from you
None
