# T06: Future, age cap and first-future confirmation

Milestone: M1 · Type: build · Depends on: T05

## What to build
The Future shows the current mix repeated at one month, three months, six months, one year, five years and ten years, with ranges and sources, stopped at the person's age 60. The person can confirm the first future as their starting point.

## Done when
- [ ] All six horizons render with cumulative counts, amount totals, ranges and a source link; weeks are derived from real dates and the arithmetic says it is repetition, not prediction.
- [ ] A birth year stops horizons at age 60, adds "Until 60" when the boundary falls between horizons, and explains the boundary without a countdown.
- [ ] A person already 60 or older sees no horizons, a plain explanation, and keeps Now, the journal and the calendar.
- [ ] Without a birth year all six horizons show, with a note that adding one enables the cap.
- [ ] "This is my starting point" appears only when evidence qualifies, stores a snapshot of the exact values and the confirmation time, and is separate from the trial.
- [ ] The trial-ended state links to Plans and does not hide the evidence.
- [ ] Every personal number on the screen opens its exact sentence sources.

## How to test
- Code tests: horizon week counts, totals, amount ranges, age-60 drop and Until 60 boundary, no birth year, already 60, snapshot immutability.
- App test: confirm the first future; the snapshot does not change after a later entry.
- Playwright: future at 1440 and 390; age-cap and no-birth-year states.
- By hand: the screen reads as arithmetic, not a forecast or a promise.

## Design
docs/design/screens/time.html. Build the future table, horizon axis and starting-point action here.

## Needs from you
None
