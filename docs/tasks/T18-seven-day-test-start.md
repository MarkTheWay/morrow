# T18: Seven-day test: start and active card

Milestone: M3 · Type: build · Depends on: T07, T11

## What to build
From a trade preview the person starts a seven-day test. Time shows one active test with its day, target, baseline and end date. Starting another closes the first as stopped.

## Done when
- [ ] Starting a test stores habit, direction, baseline weekly rate, target, start and end local dates, status and a snapshot of the preview.
- [ ] The window starts on the local day it is created and includes that day plus six; the result is due the next local day.
- [ ] Only one test is active; starting a second closes the first as stopped and keeps its record.
- [ ] An active test card shows day n of 7, the target, the baseline and the end date, without pretending to be a streak.
- [ ] A test can be ended early after confirmation and keeps what was observed.
- [ ] Starting a test is gated by the same entitlement as trade previews; ending one is always allowed.
- [ ] A test never changes the future or any confirmed observation.

## How to test
- Code tests: local start/end dates, day count, single active test, early end, entitlement gate.
- App test: start from preview, see the card, start a second, end early.
- Playwright: start and end at both widths.
- By hand: the card reads as a test, not a challenge or a streak.

## Design
docs/design/screens/time.html. Build the active-test card from the existing card and chip styles.

## Needs from you
None
