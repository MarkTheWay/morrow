# T04: Pattern reader and confirmation

Milestone: M1 · Type: build · Depends on: T03

## What to build
The person asks Morrow to find the habits in today's writing. Each proposal shows the exact sentence and highlighted phrase, asks at most two questions when a detail is missing, and waits for accept, edit, reject or add. Only confirmed observations are saved.

## Done when
- [ ] The on-device reader finds walk, read, alcohol and wake-early patterns, including explicit no and simple amounts, from whole sentences.
- [ ] Every proposal carries a quote that is a contiguous substring of the entry, a sentence index and a source of `pattern`.
- [ ] At most two clarifying questions are asked for the whole reading, and only when a detail is genuinely missing.
- [ ] Each proposal can be accepted, edited (label, amount, happened), rejected, or added from one of today's sentences.
- [ ] Saving requires every proposal to be decided; writing-only save is available when nothing is confirmed or nothing is found.
- [ ] Confirmed observations store the entry revision; rejected proposals are not stored; a later text edit cannot leave a number citing a missing sentence.
- [ ] No habits found shows a calm empty state with the writing retained, not an error.
- [ ] The reading screen is usable at 1440 and 390 with a long entry, and the AI chip says the on-device reader was used.

## How to test
- Code tests: sentence splitting, exact quotes, pattern fixtures, explicit no, amount parsing, two-question cap.
- App test: read, answer, accept one, edit one, reject one, add one, save; verify stored observations and quotes.
- App test: no habits found and writing-only save.
- Playwright: write, find habits, confirm and save at both widths.
- By hand: every highlighted phrase matches the sentence it came from.

## Design
docs/design/screens/reading.html. Build the proposal card, question field, source quote and confirmation bar here.

## Needs from you
None
