# T01: App shell, design values and Welcome

Milestone: M1 · Type: build · Depends on: T00

## What to build
A person opens Morrow, sees the welcome screen and the horizon photograph, reads what the app is and is not, and starts a journal with an optional name and birth year. The shared shell, navigation and theme are in place.

## Done when
- [ ] A fresh visit shows the welcome hero, the privacy line and one primary action; nothing overflows at 390px or 1440px.
- [ ] Starting a journal accepts an optional name and an optional four-digit birth year (1900 to the current year); a bad year shows a clear message and is not saved.
- [ ] Completing the short start sheet stores the profile and sets the trial start to that moment, then opens Today.
- [ ] "Look at a sample future" enters sample mode and does not start the trial.
- [ ] The shared shell has a desktop rail, a phone bottom bar, one topbar, a skip link and visible keyboard focus; the theme follows the device until changed.
- [ ] The screens use the named colours, type and spacing from docs/design/design.css; no one-off values.

## How to test
- App test: complete the start sheet with and without a name; reject 1899 and a five-digit year; confirm Today opens.
- App test: enter sample mode, leave it, and confirm the trial still has not started.
- Playwright: welcome and start sheet at 1440x1000 and 390x844, no horizontal scroll, labelled fields.
- By hand: the hero photograph loads, the horizon line is one thin rule, and the first action is obvious.

## Design
docs/design/screens/welcome.html. Build the wordmark, horizon line, buttons, fields, banner and page shell here; later screens reuse them.

## Needs from you
None
