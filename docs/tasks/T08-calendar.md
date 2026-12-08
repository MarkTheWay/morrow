# T08: Calendar of written days and gaps

Milestone: M1 · Type: build · Depends on: T02

## What to build
A month shows written days, safety-saved days, today and gaps. Opening a day shows the entry and its confirmed habits, or says plainly that a gap is not failure.

## Blocks
Store times in UTC

## Done when
- [ ] The month grid uses local dates, correct leading and trailing days, and month navigation.
- [ ] Written, safety-saved, today and gap have distinct marks; the legend names them; no red mark, zero or streak appears.
- [ ] Opening a written day shows the entry text and confirmed habits with sources; a safety-saved day shows no habits and says why.
- [ ] Opening a gap says "A gap is not failure" and offers to write today, not to backfill.
- [ ] An empty month shows a calm empty state.
- [ ] The phone grid keeps marks and accessible day names, hides cramped labels, and never scrolls sideways.
- [ ] Times are stored in UTC and day grouping is local; a timezone fixture proves both.

## How to test
- Code tests: month layout, local day keys, UTC round-trip across time zones.
- App test: written day, gap, safety-saved day, empty month, month navigation.
- Playwright: calendar at 1440 and 390; open a gap and a written day.
- By hand: no language of failure anywhere in the calendar.

## Design
docs/design/screens/calendar.html. Build the calendar grid, cell marks, legend and day detail.

## Needs from you
None
