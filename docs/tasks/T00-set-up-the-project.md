# T00: Set up the project

Milestone: M0 · Type: build · Depends on: none

## What to build
A project that starts with one command, has a repeatable check, keeps secrets out of git, and carries the design values into the app.

## Blocks
Git, Branches, Env vars, Secrets, CLAUDE.md, Dependency scanning, Secret scanning, Playwright

## Done when
- [ ] [Git] The project is a git repository, with its first commit on the work branch, not on the main branch.
- [ ] [Branches] Build work happens on a branch, not directly on the main branch.
- [ ] [Env vars] Settings that differ per machine come from the environment, and the app starts from the example env file once its values are filled in.
- [ ] [Secrets] The real env file is ignored by git, the app reads every key and password from the environment, and the example env file holds no real values.
- [ ] [CLAUDE.md] CLAUDE.md exists, names the one check command, links to docs/plan.md, and lists the "Rules every change follows". The check command runs lint, type checks, every test, and it passes.
- [ ] [Dependency scanning] The check command scans the project's packages for known security problems, and fails when it finds a serious one.
- [ ] [Secret scanning] The check command scans the tracked files and the git history for keys and passwords, and fails when it finds one.
- [ ] [Playwright] At least one test drives the real app the way a person would, and the check command runs it. Each run starts its own copy of the app and never reuses one that is already running.
- [ ] The named values in docs/design/design.css are brought into the app's own styles, and the page layout that every screen shares is in place.

## How to test
- Run `npm run check`; it must pass lint, typecheck, unit tests, the browser smoke test and the production build.
- Run `npm run dev`, then open the printed local address.
- Copy `.env.example` to `.env.local` with the documented values and confirm the app still starts.
- Run `git log --oneline --all` and confirm the first commit is on `lwh/work`.

## Needs from you
None
