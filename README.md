# Morrow

A private-first journal that turns written days into **Good** and **Bad** habits, patterns across the last three weeks, and optional experiments.

**Live:** https://morrow.sevendaystudio.workers.dev

Morrow is a local-first web app. The journal lives in the browser, not in an account. When someone presses **Read the day**, the page is sent through Morrow's own Cloudflare Worker to an AI reader, which names the habits already present in the writing and ties each one to its exact sentence. Safety-flagged pages are never sent.

## What it does

- **Write freely.** One page per local day, opened by a rotating prompt. Vent, list, or tell the story.
- **Read the day.** The AI separates described behaviour into Good and Bad habits. Every habit keeps the sentence that produced it. A misread can be dropped with **Not this** and restored with **Undo**.
- **One dated page per day.** Review the reading before submitting. Submission locks the page immediately. Unfinished pages lock at local midnight.
- **Explore Patterns.** A seven-part radar (Health, Energy, Mind, Money, Work, Relationships, Home) built from saved reading days.
- **Trace a pattern.** Open an area to see the habits you recorded, how many reading days included each one and the sentences behind them. You can compare a recorded rate with a weekly target you choose.
- **Choose an optional experiment.** A Bad habit can offer one small experiment from a fixed safe list. It becomes the person's chosen note and can be released at any time.
- **Review the record.** History tells the last three weeks as a story. Calendar shows gaps as silence, not failure.
- **Keep control.** JSON and Markdown export, typed-confirmation delete, no analytics or journal sync.
- **Get support.** A versioned on-device safety list stops the AI reading for high-risk entries and shows real crisis resources.
- **Take the walkthrough.** A first-run, keyboard-first tour explains the real screens and can be replayed from More.

## Stack

- React 19 + Vite + TypeScript
- Plain CSS with design tokens; no UI kit
- Local-first storage with a versioned `localStorage` record
- Cloudflare Worker for the AI reading route (`/api/ai/chat/completions`) and voice transcription (`/api/transcribe`)
- Cloudflare Workers AI as the transcription and backup model
- Vitest, Playwright and axe for tests

## Run locally

```bash
npm install
npm run dev
```

The journal, on-device reader and sample days work with no key and no server.

For the AI reader locally, add the provider key to `.env.local`:

```bash
NUMES_API_KEY=...
# optional
NUMES_MODEL=deepseek/deepseek-v4.1-flash:free
```

The key is read server-side by the Vite dev proxy and never reaches the browser.

For voice notes, run the real Worker with its Workers AI binding:

```bash
npm run cf:dev
```

The plain Vite dev server answers `/api/transcribe` with 503, so the recorder says voice needs the Worker.

## Check

```bash
npm run check
```

This runs lint, typecheck, unit tests, the Playwright journeys and accessibility scans, the secret scan, the dependency audit, a production build and a Worker dry-run deploy.

A change is complete only when this passes.

## Deploy

```bash
npx wrangler login
npm run cf:secret   # stores NUMES_API_KEY as a Worker secret
npm run cf:deploy
```

The test deployment is served at `https://morrow.sevendaystudio.workers.dev`.

## Privacy and boundaries

- The journal is stored unencrypted in the browser. The app says so plainly.
- [Configure account sign-in](docs/accounts.md) for Google, Apple and Microsoft. Journal data stays local.
- When **Read the day** runs, the Worker receives today's page, up to 14 earlier pages capped at about 6,000 characters, and the known habit names. Safety-flagged pages are excluded.
- A voice note sends its audio once to become text. The audio is not stored or logged, and the transcript is reviewed before it lands.
- The provider key lives in the Worker secret store, never in the browser or an export.
- Morrow does not diagnose, predict disease, estimate a lifespan, prescribe calories or weight changes, or guarantee an outcome.
- Good and Bad label habits, never people.
- A day without a reading is silence, not a zero.

## Project layout

```text
src/lib       pure domain logic: dates, safety, reading, frequency, domains, scenarios, ideas, storage, export
src/state     the store and persistence
src/screens   one file per screen
src/components shared UI, including the walkthrough
src/styles    tokens and global CSS
worker/       Cloudflare routes for AI reading and transcription
tests/        Vitest units and Playwright journeys
docs/         product plan, design system and deployment notes
```

`CLAUDE.md` holds the rules every change follows. `docs/plan.md` is the product source of truth and `docs/design.md` is the visual system.
