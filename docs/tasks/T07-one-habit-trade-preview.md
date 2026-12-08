# T07: One-habit trade preview

Milestone: M1 · Type: build · Depends on: T06

## What to build
From the future, the person previews one change: choose a qualifying habit, more or less, and a weekly target. Morrow recomputes the selected horizon with that one frequency replaced and every other habit held constant, and says plainly what it cannot know.

## Done when
- [ ] Only habits that qualify for Now can be selected; direction is more or less; target is 0 to 7 in half-day steps and invalid values are refused.
- [ ] The selected horizon shows current versus changed counts and amounts, with a range, using the same arithmetic as the future.
- [ ] The screen says the change is arithmetic, not advice, and that Morrow cannot know what it displaces.
- [ ] Saving a preview stores only a snapshot; it never changes the confirmed observations or the future.
- [ ] The preview is usable at 1440 and 390, with the comparison readable in one pass.
- [ ] The 7-day test action is present and clearly unavailable until the test milestone is built.

## How to test
- Code tests: trade replacement, held-constant habits, half-day targets, invalid target, range.
- App test: choose habit and direction, change target, read both columns, save preview.
- Playwright: preview at both widths.
- By hand: the caveat is impossible to miss and the screen gives no advice.

## Design
docs/design/screens/time.html. Build the trade controls and comparison columns.

## Needs from you
None
