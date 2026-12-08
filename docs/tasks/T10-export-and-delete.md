# T10: Export and delete everything

Milestone: M1 · Type: build · Depends on: T09

## What to build
A person can export the journal as JSON or readable Markdown at any time, and can delete everything after typing a confirmation. The AI key never appears in an export.

## Done when
- [ ] JSON export includes profile, entries, observations, tests, subscription, safety and settings, and excludes the AI key and all sample data.
- [ ] Markdown export is a readable diary with dates, text and confirmed habit sources.
- [ ] Downloads have clear filenames and work after the trial has ended.
- [ ] Delete requires typing DELETE, offers export first, removes every `morrow.*` key, and returns to the welcome screen.
- [ ] After delete, the app says plainly that browser backups may still hold a copy.
- [ ] No export or delete path logs raw text or the key.

## How to test
- Code tests: JSON shape, key exclusion, sample exclusion, Markdown content, delete clears all keys.
- App test: export both formats, delete with a wrong and a right confirmation.
- Playwright: export and delete journeys.
- By hand: open the exported JSON and search for the key and sample text.

## Design
docs/design/screens/settings.html. Reuse the danger zone and button styles.

## Needs from you
None
