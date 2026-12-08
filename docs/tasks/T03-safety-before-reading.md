# T03: Safety before reading

Milestone: M1 · Type: build · Depends on: T02

## What to build
Before any habit reading, Morrow checks the writing for a crisis. A high-confidence signal stops the reading, pauses the future, shows real resources for the chosen country, and lets the day be saved without analysis. An ambiguous signal shows resources without forcing a stop.

## Done when
- [ ] A versioned on-device phrase list classifies text as high, ambiguous or none; negation, quotation and third-person mentions are suppressed by fixture-tested rules.
- [ ] A high-tier entry stops reading, pauses the future, and offers "Save the day without analysis"; no observations are created.
- [ ] An ambiguous entry shows the resources and the same save choice but does not pause the future.
- [ ] A flagged entry is never sent to the AI reader, proven with a mocked fetch that must not be called.
- [ ] Resources filter live by country (United States, United Kingdom and Ireland, Australia, Canada, India, Elsewhere) and include crisis, domestic-violence and emergency numbers; findahelpline.com is always last.
- [ ] The future resumes only after an explicit "I'm safe right now", which stores the resume date.
- [ ] No crisis text appears in console logs, errors or analytics.

## How to test
- Code tests: high, ambiguous and none fixtures; negation ("I would never..."), quotation, hyperbole, third person, and a real first-person disclosure.
- App test: high-tier save without analysis; future stays paused; resume requires the explicit action; ambiguous keeps the future open.
- Playwright: trigger the safety screen, change country, save the day.
- By hand: read the resource list for accuracy and tone; clay is used only here.

## Design
docs/design/screens/safety.html. Build the resource row, safety dock and calm safety layout here.

## Needs from you
None
