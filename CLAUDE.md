# Morrow

A private, local-first journal with a time axis. The source of truth is `docs/plan.md`; the visual rules are in `docs/design.md`.

## Check

`npm run check` runs lint, typecheck, unit tests, the Playwright smoke journey, the secret scan, the dependency audit, a production build and a Worker dry-run deploy. A task is done only when this passes.

## Rules every change follows

- (Modularity) Each file has one job that can be said in one line, and no file has become a catch-all.
- (Separation) Screen code, business rules and data access live in separate places, and the rules can be tested without the screen.
- (Secure defaults) With a setting missing, the app takes the safe path: the safest reading that works, new entries private, no network beyond the two named routes, no analytics.
- (Voice) A recording leaves the browser exactly once, to become text. Neither the audio nor the transcript is stored or logged, and the words are reviewed before they land.
- (Advice) The app shows patterns and optional ideas. It never tells a person what to do, promises an outcome, or gives medical, therapy, calorie, weight or diet advice.
- (Structured logs) The app logs errors and key events with a time, a level and a message, and never logs journal text, quotes, prompts, keys or passwords.
- (Error handling) A failure shows the user a plain message and is logged with detail. No raw error or stack trace reaches the screen.
- (Input validation) Every input is checked at the boundary for type, size and allowed values. Bad input gets a clear error and is never saved.
- (XSS) Journal text, quotes and AI output are rendered as text, never as HTML. No `dangerouslySetInnerHTML`.
- (PII minimization) Every personal field the app collects is used by a feature in the plan. Nothing is collected just in case.
- (Accessibility) Every screen works by keyboard alone, form fields have labels, focus is visible, and an automated accessibility scan reports no serious problems.
- (Responsive design) Every screen is usable at phone width: nothing cut off, no sideways scrolling, targets at least 44px, form text at least 16px.
- (Screen states) Every screen that loads data shows a loading, empty and error state where those can occur.
- (Testing) Every feature has tests for the normal case and at least one failure case, and the check command runs them all.
- (Design) Every screen uses the colours, type, spacing and shared components described in `docs/design.md`. No one-off values. A piece that a second screen needs becomes a shared component.
