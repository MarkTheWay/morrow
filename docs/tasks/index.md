# Tasks

A milestone is a group of tasks that ends in something you can open and try.

> These are the original build tasks. The shipped product is described in `docs/plan.md` and `docs/design.md`; where a task below still mentions confirmation, Now, amounts or horizon tables, the plan is the source of truth.

- **M0 · Setup** — the project starts, checks and holds its design values.
- **M1 · Spine** — a working private journal: write, safety, read habits, confirm, Now, futures, trade preview, calendar, settings, export/delete, trial and sample mode. 12 build tasks, then a review.
- **M2 · AI reader** — optional, off by default, consent and a separate key, quote-verified proposals with pattern fallback. 2 build tasks, then a review.
- **M3 · Seven-day test** — start a test from a preview, see its progress and result, and never let it rewrite the arithmetic. 2 build tasks, then a review.

| ID | Title | Milestone | Type | Depends on | Status | Note |
|---|---|---|---|---|---|---|
| T00 | Set up the project | M0 | build | none | todo |  |
| T01 | App shell, design values and Welcome | M1 | build | T00 | todo |  |
| T02 | Journal entries and drafts | M1 | build | T01 | todo |  |
| T03 | Safety before reading | M1 | build | T02 | todo |  |
| T04 | Pattern reader and confirmation | M1 | build | T03 | todo |  |
| T05 | Evidence and Now | M1 | build | T04 | todo |  |
| T06 | Future, age cap and first-future confirmation | M1 | build | T05 | todo |  |
| T07 | One-habit trade preview | M1 | build | T06 | todo |  |
| T08 | Calendar of written days and gaps | M1 | build | T02 | todo |  |
| T09 | Settings and privacy controls | M1 | build | T01 | todo |  |
| T10 | Export and delete everything | M1 | build | T09 | todo |  |
| T11 | Trial, plans and entitlement | M1 | build | T06, T07 | todo |  |
| T12 | Sample mode isolation | M1 | build | T01, T06, T08 | todo |  |
| T13 | Review milestone 1 | M1 | review | T01, T02, T03, T04, T05, T06, T07, T08, T09, T10, T11, T12 | todo |  |
| T14 | Optional: AI provider key and spending limit | M2 | you | none | todo | Optional |
| T15 | AI settings, consent and key storage | M2 | build | T09 | todo |  |
| T16 | AI reading pipeline and fallback | M2 | build | T04, T15 | todo |  |
| T17 | Review milestone 2 | M2 | review | T15, T16 | todo |  |
| T18 | Seven-day test: start and active card | M3 | build | T07, T11 | todo |  |
| T19 | Seven-day test: progress and result | M3 | build | T18 | todo |  |
| T20 | Review milestone 3 and the whole app | M3 | review | T18, T19 | todo |  |
