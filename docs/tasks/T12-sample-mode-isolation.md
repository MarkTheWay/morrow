# T12: Sample mode isolation

Milestone: M1 · Type: build · Depends on: T01, T06, T08

## What to build
A person can look at a complete sample future before writing anything. Sample data is visibly separate, never starts the trial, never enters real arithmetic and never exports.

## Done when
- [ ] Sample data lives only in `morrow.sample.v1`, carries `isSample`, and every real query filters it out.
- [ ] Entering sample mode does not complete onboarding, start the trial or change the real profile.
- [ ] Every sample screen shows a banner that says it is sample data.
- [ ] Leaving sample mode returns to the real welcome or Today without residue.
- [ ] Sample data is excluded from JSON, Markdown and all real counts; a test proves it.
- [ ] The sample future uses the documented example (birth year 1972, age cap in 2032) and demonstrates every main state.

## How to test
- Code tests: sample isolation, real queries filter sample entries, trial unchanged, export exclusion.
- App test: enter sample, visit Today/Time/Calendar, leave, confirm real state is untouched.
- Playwright: sample journey at both widths.
- By hand: the sample banner is unmistakable.

## Design
docs/design/screens/welcome.html and docs/design/screens/time.html. Reuse the sample banner and existing screen components.

## Needs from you
None
