# T19: Seven-day test: progress and result

Milestone: M3 · Type: build · Depends on: T18

## What to build
While the test runs, its card counts observed target days from confirmed writing. On day eight it shows observed versus baseline with a range and a plain statement that this is not proof of cause. The person can keep it, adjust it into a new preview, or let it go.

## Done when
- [ ] Progress counts only confirmed observations inside the test window; an explicit no counts as observed, silence does not.
- [ ] On day eight the result shows observed days, the baseline weekly rate and the difference with a range, and says plainly that it is not proof of cause.
- [ ] Fewer than three observed days shows "not enough evidence" instead of a result.
- [ ] Keep stores the result on the test; adjust opens a trade preview seeded with the test values; let go closes the test without deleting it.
- [ ] A result never changes the arithmetic, the confirmed observations or a future horizon.
- [ ] The card is readable at 1440 and 390 and does not use pass/fail colour.

## How to test
- Code tests: observed counting, explicit no, silence, day-eight result, insufficient evidence, keep/adjust/let go.
- App test: run a window with enough and too little evidence; keep, adjust, let go.
- Playwright: result state at both widths.
- By hand: the result does not congratulate, shame or promise an outcome.

## Design
docs/design/screens/time.html. Build the result panel and actions from the existing comparison and card styles.

## Needs from you
None
