# T02: Journal entries and drafts

Milestone: M1 · Type: build · Depends on: T01

## What to build
A person writes today's entry, leaves and comes back to the same draft, saves it, and can edit today's text later. Past entries are readable and locked. An entry can be kept away from the AI reader.

## Done when
- [ ] Saving stores one entry for the local day with text, created/updated UTC timestamps, a revision and a local-only flag.
- [ ] A draft survives a refresh and is cleared once the entry is saved.
- [ ] Only today is editable; a past day opens read-only with its text and date.
- [ ] Editing the text of a saved entry increments the revision, deletes that day's confirmed observations and clears confirmation; the screen says the day needs a new reading.
- [ ] The local-only switch persists and plainly says the entry will not be sent to the AI reader.
- [ ] A full browser store shows an export-first error and never silently drops the save.
- [ ] A change from another tab shows a conflict banner with a reload action instead of overwriting.
- [ ] Long text scrolls inside the sheet; the phone input uses 16px text and no horizontal scroll appears.

## How to test
- Code tests: local day keys across midnight, UTC timestamps, revision increment, draft round-trip, quota error path.
- App test: write, refresh, save, reopen, edit, confirm observations were cleared, toggle local-only.
- Playwright: write and save at 1440 and 390; the saved text is visible after reload.
- By hand: fill the store until quota fails and read the message.

## Design
docs/design/screens/today.html. Reuse the page shell, writing sheet, field, button, banner and chip components.

## Needs from you
None
