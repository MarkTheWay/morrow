# T05: Evidence and Now

Milestone: M1 · Type: build · Depends on: T04

## What to build
Time opens on Now: the last three weeks of confirmed writing, each habit's observed days, weighted weekly rate, average amount, confidence and the exact sentences behind it. Silence is excluded, never counted as zero.

## Blocks
Data modeling

## Done when
- [ ] The weighted rate uses 3/2/1 week weights, counts only confirmed observations, counts an explicit no as an observed no, and excludes unwritten or unmentioned days.
- [ ] A missing week is excluded from the denominator; the screen shows how many days were observed.
- [ ] A habit enters Now only with at least 3 observed days, 2 distinct weeks and 3 real written days; otherwise the screen says "not enough evidence yet".
- [ ] The 80% Wilson interval and a three-level confidence marker are shown; thin evidence widens the range.
- [ ] A 21-day strip distinguishes written, silence and safety-saved; no streak, score, red mark or verdict appears.
- [ ] Each habit row opens sources with the exact quotes, dates and confirmation.
- [ ] All figures are recomputed from confirmed observations on render and never stored as truth.

## How to test
- Code tests: silence vs explicit no, missing week, weights, minimum evidence, Wilson interval, average amount.
- App test: Now with full evidence, thin evidence and no evidence; open sources.
- Playwright: Now at 1440 and 390; no horizontal scroll.
- By hand: read every label for judgment or identity language.

## Design
docs/design/screens/time.html. Build the day strip, habit row, confidence marker and sources accordion here.

## Needs from you
None
