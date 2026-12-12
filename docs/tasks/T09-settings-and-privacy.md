# T09: Settings and privacy controls

Milestone: M1 · Type: build · Depends on: T01

## What to build
Settings holds the optional name and birth year, theme, resource country and the plain privacy disclosure. Explain when the always-on reader sends text and when a page stays on the device.

## Blocks
Secure defaults

## Done when
- [ ] Name and birth year can be changed; the birth year validates and the age cap follows it.
- [ ] Theme can be system, light or dark and persists; the default is system.
- [ ] Country persists and drives the safety resource list.
- [ ] The privacy section says the store is unencrypted in this browser, that anyone with the device or an extension may read it, that browser backups may exist, and that the AI provider's retention applies only when the AI reader is used.
- [ ] The AI section explains the reader's status, lists the providers and offers a connection check without asking for credentials.
- [ ] Export and delete live here and remain reachable on a phone.
- [ ] Every field has a label, every control is keyboard reachable, and the page has one heading order.

## How to test
- App test: change name, reject a bad birth year, switch theme, change country, reload and confirm each persisted.
- Playwright: settings at 1440 and 390; keyboard tab through the form.
- By hand: read the privacy copy for overclaiming.

## Design
docs/design/screens/settings.html. Build the settings nav, setting row and privacy section.

## Needs from you
None
