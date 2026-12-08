---
status: tasked
app_type: web
stack: React 19 + Vite + TypeScript, local-first journal, Cloudflare Worker for the AI route
---

# Morrow

## What we're building

A private journal with a time axis. One page a day, opened by a rotating prompt. The person writes what happened; Morrow reads the page, draws out the habits already inside the language, and labels each one **Good** or **Bad**. No habit is scored, no day is compared with another, and saving a reading never locks the page.

The reading is a table of habits, each tied to its exact sentence. The habits then converge on one abstract point — the direction these days lean — and the reading can be saved. Saving marks the reading; the page stays open and editable until midnight, when the clock closes it.

The future is a radar of seven parts of a life: **Health, Energy, Mind, Money, Work, Relationships, Home**. The violet shape is the current share of reading days with a good habit in each part; the cream outline is the potential if the bad-only days were good. Each part opens onto the habits behind it, the sentences that named them, 1, 3, 6 and 12 months of arithmetic at the observed rate, and a small set of **cautious scenarios**: plain lines about what a repeated pattern could make easier or harder. A scenario is a general possibility from a fixed, reviewed list, never a prediction about this person, a diagnosis, or a promise. There is no human figure and no forecast. The old one-habit fork survives as an optional **What if** inside the future, behind its seven-day and plan gates.

## Who it's for

People who already write, or want to write, a few honest lines about their day and want to see what those lines add up to without a score, a streak, a diagnosis, or a lecture. It is for someone who would rather be shown the evidence than told what to do. It is used at a desk in the morning and on a phone at night, so it must be quiet at both sizes.

## The rules of the loop

- **One entry per local day.** Writing stays open all day. Only today can be written; past days are read-only.
- **Midnight closes the day.** A closed day can never be edited. The safety stop can also close a day immediately.
- **Saving is a marker, not a lock.** **Save this reading** records the reading and its timestamp. The page stays open and editable until midnight, and the last saved reading replaces the one before it.
- **The reader decides immediately.** There is no accept/reject ceremony and no clarifying-question queue. A misread can be dropped with one quiet **Not this** and put back with **Undo**.
- **Good and Bad are labels on habits, never on the person.** Those are the only two labels the product uses. The reader names a described behavior first and asks whether it fits; it does not infer a moral worth or a future outcome.
- **A scenario is a possibility, not a prophecy.** A scenario answers one question: if this pattern kept repeating, what could become easier or harder? It comes from the app's short fixed list, carries a limit line, and never diagnoses, names a disease, estimates weight or lifespan, or promises an outcome. No scenario appears without a confirmed habit and its source sentences.
- **The app offers, the person chooses.** A suggested experiment is optional, small, and replaces nothing until the person chooses it. It is not advice, and it carries no guaranteed result.
- **A different prompt every day.** Twelve prompts rotate by date, so a given day always has the same prompt. None is guilt-framed.
- **An experiment is a note, not a task.** A person can choose one optional experiment for a bad habit. The experiment is a small reflection or action for the same time, drawn from the app's small safe set, never a medical or diet instruction. The app stores the habit, the experiment and the start date. It counts only saved reading days. A day without a reading is silence. One experiment at a time; choosing another replaces it, and **Let it go** removes it.
- **A blank day is blank, not zero.** A day without a saved reading is silence in the denominator.
- **The future is open from the first reading.** It draws a direction only when there is something to draw, and it says "quiet" when there is not.
- **The what-if waits seven calendar days.** The optional one-habit comparison keeps its gate. The seven domains do not.
- **A missed day does not reset anything.** Calendar days pass; writing is not a debt.
- **Sample mode bypasses the gates** and never touches the real journal, trial or exports.
- **No scores, no comparisons, no softening.** The copy carries weight without shame, and no screen calls the person weak.

## First version

**In:**
- A local journal: one entry per local day, autosaved, with a draft that survives a refresh. The day closes at midnight; the safety stop can close it earlier.
- Twelve rotating prompts, stable per date, drawn from ordinary life.
- A careful on-device reader that never sends text anywhere. It is the floor under the AI reader: it runs when the safety list stops the page, when the page is over the character cap, or when the AI route fails.
- An always-on AI reader reached through the app's own `/api/ai` route. The route runs on Cloudflare, holds the provider key as a Worker secret, and is never available to the browser. The AI reader is the main loop; it is excluded for safety-flagged pages and capped at 6,000 characters of the day's page plus recent context. If the primary model is at capacity, a backup model on Cloudflare reads the same capped request.
- The new daily flow: prompt above a rounded composer → send → inline honest loading → Good/Bad habit table with exact quotes → save panel → convergence bracket. The save sits above the photograph so a phone user does not scroll past two screens of art to keep the day. The AI reading is primary; the on-device fallback appears only when the AI route cannot be used.
- Voice notes in the composer: speak instead of typing, up to three minutes, with pause/resume, a live waveform drawn from the microphone, and a review step where the transcript can be fixed before it is added to or replaces the page. Audio is sent once through `/api/transcribe` to Cloudflare's Whisper model and is never stored or logged.
- The reading table: Good and Bad lanes, one row per habit, the exact sentence with the matched words marked, a unit (for example "morning walks"), reader provenance, and a quiet per-habit correction. A detailed day can name up to twenty habits, and a habit keeps its time ("gaming from 8p.m to 2 a.m") inside the quote. A bad habit can carry one optional experiment for the same time. The app chooses it from a short safe set by the habit and the late marker in the person's sentence: late scrolling offers "Choose a time to put the screen away", late gaming offers "Choose a time to stop gaming", and late sleep offers "Choose a time to wind down". The experiment is not an extracted habit and never claims an outcome. If no safe experiment fits, none is shown, and the lane says Morrow will not force one. The Bad lane says that a small experiment may fit the moment, that only the person can choose it, and that it makes no promise about what will happen.
- **Try this**: one button on a bad habit's experiment makes it the person's chosen experiment. It is stored with the journal and shown on Today and on Future. Its note names the old habit and the start date, and says the experiment is for that time and can be changed or let go. It shows the saved reading days since the choice and the days the old habit appeared in them. If the reading on the page is not saved yet, the note says so and asks for a save. One experiment at a time; **Let it go** removes it. The note is the person's choice, not advice or a promise.
- The bracket: Good and Bad habits over a ready-made duotone horizon, split violet and ember, with a text caption. No human figure, no score, no promised outcome.
- Saving: `savedAt` marks the reading. The page remains editable until midnight. `sealedAt` is written by the clock (or the safety stop) and is the only permanent transition.
- The future: a seven-axis radar with a violet current shape and a cream dashed potential shape, a selectable domain detail, the habits and source sentences behind it, cautious scenario cards from the app's fixed list, and - once three reading days have landed - 1, 3, 6 and 12-month lines of arithmetic. The current shape is the share of reading days with a good habit; the potential treats bad-only days as good. A quiet domain says the horizon is waiting. A scenario appears only for a habit with enough evidence; it carries its own limit line and never reads as a forecast about the person.
- History: the last 21 days as a strip, then a short written summary of the three weeks, then Good and Bad sections. Each habit is a story line with its name, its appeared/reading-day count, its most recent day, a 21-day mark and every source sentence behind a disclosure. No side-by-side table.
- The optional what-if: choose a habit with enough evidence, set a target from 0 to 7 days a week in half steps, and see one year at the current rate and at the target. It keeps the seven-day gate and the paid access check.
- A seven-day test that reads what the person writes rather than asking for checkboxes. It never changes the arithmetic by itself.
- A calendar of written days and gaps. A gap is labelled silence, not failure. No streaks and no red marks.
- Safety before reading: a versioned on-device phrase list with a high tier that stops the reading and shows real resources, and an ambiguous tier that offers support without forcing a stop. A high-tier entry can still be saved without analysis. Flagged text is never sent to the AI reader.
- Privacy: local-first storage, an always-on AI reader with safety-flagged pages excluded, JSON and Markdown export, delete everything, no raw-text logs, no analytics, no third-party runtime requests beyond the two named routes.
- A single dark field with the landing page's violet and ember light. The top bar has `Today`, `Future` and `More`; History, Calendar, Settings, Plans, Support and **Walkthrough** live in More. Each screen has one primary action, and secondary detail is collapsed or moved off the main path.
- Trial and plans: the trial starts at onboarding, lasts seven days, and needs no card. $6.99/month or $49/year. Checkout is a clearly marked demo. Writing, the future, history, the calendar and export stay free after the trial. The what-if stays open through a first-fork grace until 30 days after sign-up, then locks; tests lock when the trial ends.
- A first-run walkthrough: a short, fixed tour that opens once after onboarding, spotlights the real interface, and explains writing, reading, correcting, saving, the future, scenarios and the More menu. It can be skipped and replayed from More at any time. It reads no journal text and writes only a seen flag in this browser.
- A sample-days mode to see the full experience without writing, including the future and the what-if without the gates.

**Not yet:**
- Real accounts, cloud sync, real payment processing, email, native apps, sharing, therapist/clinician features, import from other journals, reminders/notifications, multi-language UI, family accounts.
- Any medical, diagnostic, calorie, weight, mortality, or disease prediction feature. Never.
- Backfilling past days; only today can be written.
- Encrypted local storage. The app says plainly that the browser store is not encrypted. Encryption, a passphrase and a server are later work.
- Receipt export or printing. The receipt is screen-only in this version; JSON and Markdown export remain in Settings.

**Build slices:** Milestone 1 is the spine (journal, on-device reader, reading table, bracket, save, future, history, calendar, safety, trial, export/delete). Milestone 2 is the always-on AI reader with domains and units, plus the Cloudflare route. Milestone 3 is the seven-day test and the optional what-if. The first version is complete when all three are done.

## What people can do

**Welcome / start**
- Read the promise, the privacy line and the trial terms without scrolling through a marketing site.
- Begin a journal: optional name, optional birth year for the age-60 what-if cap. Finishing the sheet starts the trial and day one.
- Explore sample days without creating a journal, starting the trial, or storing real data. The sample banner is always visible.
- See "not medical care" and "stored unencrypted in this browser" before starting.

**Walkthrough**
- On the first day, see a short tour over the real screen: what Today is, how to write, what **Read the day** sends, why Good and Bad describe habits, how to correct and save, what Future draws, how a scenario stays a possibility, and where History, Calendar, Settings and Support live.
- Move with **Next**, **Back**, **Skip**, or Escape. The tour is keyboard-first, keeps focus inside its card, and stops under reduced motion.
- Press **Back to today** at the end, or replay the tour from **More → Walkthrough** whenever it would help.
- The tour reads no journal text, makes no model call, and stores only `morrow.guide.v1` so it does not open every day.

**Today — write, read, save**
- See one prompt for the day and write freely in a rounded composer. A draft survives refresh.
- See the word count and the day number.
- Press **Read the day** to see the reading inline, on the same page. The page is not closed.
- See the AI reading arrive in place; if the route cannot be used, an honest line says so and the on-device fallback reading is shown.
- Read the Good/Bad table, drop a misread with **Not this**, and put it back with **Undo**.
- Press **Work on this** on a bad habit's experiment to make it your chosen experiment. The note sits above the reading with its count. Choose one at a time; **Let it go** removes it.
- See the convergence bracket under the table: one horizon, split violet and ember, with the Good and Bad habits on either side. It is a picture, not a verdict.
- Press **Save this reading**. The reading is marked with a time; the page stays open. Edit the words, read again, and save the new reading. A habit dropped after saving brings the save panel back, so the stored reading is only replaced on purpose.
- Return to a closed day and read the sealed page, its habits and its receipt.

**The reading**
- See each habit with the exact sentence it came from, labelled Good or Bad, with the matched words marked and a unit.
- Drop a misread with **Not this**; the line stays visible, dimmed, and the bracket and counts update. **Undo** restores it.
- See when the AI reader is working, when it failed, when the page was kept local, or when the page stopped at safety. In each case the on-device fallback has already read the page.
- See an ambiguous-safety banner with support options without losing the day.
- Save the reading without closing the page; the save panel says plainly that the clock is the only thing that closes a day.
- See the chosen-experiment note above the reading. It names the experiment, the day it started and the saved reading days since. It says that only a saved reading counts, that a day without a reading is silence, and that the experiment can be changed or let go.

**Future**
- See a seven-axis radar: Health, Energy, Mind, Money, Work, Relationships (shown as People), and Home.
- See the violet **Current** shape: the share of reading days with a good habit in each part. See the cream dashed **Potential** shape: the same days if the bad-only days were good. The rings are quarters of reading days, never a score.
- See each domain's direction — lifting, holding, slipping or quiet — and the good/bad days behind it.
- Open a domain to see its habits, units, appeared/reading-day counts, its current and potential day counts, every source sentence, cautious scenario cards for habits with enough evidence, and, once three reading days have landed, 1, 3, 6 and 12-month arithmetic at the observed rate. A quiet domain says a shape and a horizon are waiting.
- Read a scenario as one general possibility: "Regular movement can make everyday physical tasks feel easier…" with a limit line that says the journal cannot see the body or the rest of the person's life. A scenario never appears for a one-off sentence, a habit outside the reviewed list, or a habit without its source.
- On a bad habit's scenario, see one optional experiment and a **Try this** button. Choosing it makes the experiment the chosen note above the field; **Let it go** releases it. The experiment is the same small safe-set line used on Today, not a model answer and not advice.
- Read the caveat: these are counts at the rate written, not promises; the potential adds no days the person did not write; a day without a reading stays silent.
- See the chosen-experiment note above the field, with the same count and the same release action.
- See the paused state when the future is paused, with a resume action and support.
- Open the optional **What if** for one habit, two rates and one year. Before seven calendar days or without paid access, the what-if says so plainly; the seven domains stay open.

**History**
- See a short written summary of the last three weeks, the 21-day strip, and then the Good and Bad sections as one column.
- See each habit as a story line: its name, the days it appeared against the days Morrow could read, its most recent day, and its confidence in a short sentence inside the line.
- Open any habit line to read every source sentence, with the date, the label and the reader.
- See "the record is still thin" when the evidence is thin, without being told the record is a failure. No habit is called a score.

**The what-if**
- Before seven calendar days: see the gate, the days woven, and the history link. No locked door.
- After the gate: choose a habit with enough evidence and set a target from 0 to 7 days a week in half steps.
- See the same year twice: at the rate the days show, and at the target, with a rolling count, a delta and the draggable seam.
- Read the caveat: every other habit is held constant, and Morrow cannot know what a change displaces.
- Start a seven-day test from the what-if; later see the result, keep it, or let it go. A test result never changes the arithmetic by itself.
- See the paid boundary in plain words if the what-if is not part of the current access.

**Calendar**
- Move between months, not beyond the current month.
- See written days, gaps, today, and safety-saved days.
- Open a written day to read the entry and its habits with sources, or open its receipt if it is closed.
- Open a gap and see "A gap is not failure," not a zero or a broken streak.
- See a legend: written, gap, safety-saved. No "missed" or "streak" language.

**Settings**
- Edit name and birth year; remove birth year to remove the what-if age cap.
- Check the AI connection and read exactly what leaves the browser when a page is read: the page, up to 14 earlier pages capped at 6,000 characters, the known habit names, the primary provider and the Cloudflare backup.
- Review the days in the calendar.
- Export everything as JSON and as Markdown.
- Delete everything with a typed confirmation and an export-first path.
- See trial/subscription status, plan prices, the demo checkout, and cancel a demo plan.
- Read the full privacy and not-medical notes.

**Safety**
- See real crisis resources for a chosen country: US 988 and Crisis Text Line, Samaritans, Lifeline Australia, Canada 988, India Kiran/AASRA, and findahelpline.com elsewhere; domestic-violence and emergency numbers.
- Save today's writing without analysis and without changing the future.
- Resume the future only with "I'm safe right now"; the pause and resume are dated.
- Return to writing without being asked to explain anything.

**Plans**
- See the trial/grace state, the two plans in cents, and what stays free.
- Choose monthly or yearly and go through a demo checkout that takes no card and states it clearly.
- Cancel a demo plan from Settings.
- Continue with writing, the future, the calendar, history and export for free; the what-if and tests stay locked.

## What the app remembers

- **Profile:** optional name, optional birth year, onboarding completion (the trial and the what-if gate start), country for resources. No AI endpoint, model or key. No theme is stored; the app is always the landing's dark field.
- **Settings:** no AI on/off flag. The reader is always on; an older stored `aiEnabled` value is ignored on load.
- **Entries:** one per local day, with the raw text, created/updated timestamps (UTC), a revision number, sample flag, safety tier (`high`, `ambiguous`, or none), safety-saved flag, `savedAt` (the last saved reading) and `sealedAt` / `sealedBy` (`you` or `midnight`). `savedAt` can move; `sealedAt` is written once. Older records that still carry `localOnly` load normally; the field is ignored.
- **Observations:** one per habit-day. Habit key, label snapshot, polarity (`good` or `bad`), the exact quote, the matched words, the sentence index, the entry revision, the reader source (`pattern` or `ai`; `manual` is reserved), up to two domains, a unit, the optional experiment when one was offered, creation time, and sample flag. There are no amounts or yes/no rows: an observation means the habit appeared in the writing that day.
- **Chosen experiment:** the habit key, its label snapshot, the chosen experiment, the start date, the creation time and the sample flag. One experiment at a time; the record is a note, not a task or a score. The stored field keeps its old `focus` name so existing journals open unchanged.
- **Habit registry:** not a fixed list. The AI reader reuses the keys and labels already in history; the on-device reader uses its own narrow rule set. Labels are snapshots so old days stay readable.
- **Trial, grace and subscription:** trial start/end, plan (`monthly` or `yearly`), subscription start/end, and `demo: true`. Access is computed from timestamps on read; there is no background job.
- **Trade tests:** habit, direction, baseline and target rates, start/end local dates, status, and the result. A test does not rewrite the arithmetic.
- **Safety state:** whether the future is paused, the pause date, the resume date, and the chosen resource country. No crisis text is stored in this flag.
- **Draft:** the current unsaved writing, in its own storage key, so a refresh or a storage error does not lose it.
- **Sample state:** a separate fixed sample journal with 14 reading days and observations. Every real query filters sample rows out. Sample mode never starts the trial and is never exported.
- **Derived, never stored as truth:** the reading, the domain views, evidence, confidence, ranges, what-if values and calendar stats. They are recomputed from observations on every render.
- **Storage:** one versioned localStorage record, `morrow.v1`, plus `morrow.draft.v1` and `morrow.sample.v1`. The app checks quota on every write and never silently drops a save. A `storage` event from another tab shows a conflict banner and a reload action instead of overwriting. Unknown versions open a read-only recovery screen with a raw export and a reset. Older records that used `confirmedAt` and `happened: false` are migrated: the timestamp becomes the seal, and the old "did not happen" rows are dropped rather than misread.

Who can see it: the person, on this device. No account, no analytics. The store is unencrypted, so anyone with access to this browser profile, the device, or an extension that can read the page may be able to read it. When a page is read and is not safety-flagged, the page (up to 6,000 characters), up to 14 earlier pages (up to 6,000 characters) and the known habit names are sent through Morrow's Cloudflare route to the DeepSeek model served by Numes; if that model is at capacity, a backup model on Cloudflare reads the same request. A voice note sends its audio once through the same Worker to Cloudflare's Whisper model; the recording is not stored or logged, and only the returned text reaches the page. Each provider's retention policy applies. The key lives in the Worker secret store, never in this browser and never in an export.

## Stack

React 19 + Vite + TypeScript, with plain CSS variables and no UI kit. The journal is local-first because the writing is intimate and the core logic does not need a server; this keeps the whole app testable in a browser and avoids pretending a real account or payment system exists. Fonts are bundled with `@fontsource`; no runtime font, image, analytics or model request happens unless the person reads an entry or records a voice note.

The AI reader has one small server seam: a Cloudflare Worker serves the built assets and answers `/api/ai/chat/completions`. It validates the request, attaches `NUMES_API_KEY` from the Worker secret store, strips the browser origin and forwards the call server-to-server. If the primary provider is at capacity or unreachable, the Worker runs a backup model through the Workers AI binding with the same capped messages. The Vite dev and preview servers expose the same path from `.env.local` so the loop can be tested locally. If the route is missing, misconfigured or unavailable, the on-device fallback carries the loop. The key is never in the client bundle.

Voice notes use a second route on the same Worker. `POST /api/transcribe` accepts one raw audio body (WebM/Opus in Chrome and Firefox, MP4/AAC in Safari), checks the declared type and the first bytes, caps the body at 4 MB, limits each IP to 12 transcriptions per ten minutes, and calls `@cf/openai/whisper-large-v3-turbo` through the Workers AI binding with a fixed task, language and beam size. Only `text` travels back. The audio is held in memory for the request only: it is never written to storage, a log or a response, and provider errors are replaced with one plain message. A recording is capped at three minutes in the client, which keeps the body well under the 4 MB limit.

Deployment: `npm run cf:deploy` builds and publishes the Worker with static assets. The test deployment lives at `https://morrow.sevendaystudio.workers.dev`. `wrangler.jsonc` sends only `/api/*` through the Worker; every other path is served as an asset. `public/_headers` applies CSP, frame denial, no-referrer, noindex and cache rules to the assets. `public/robots.txt` keeps the app out of search.

Code organisation: `src/lib` holds pure domain logic (dates, safety, prompts, reading, frequency, domains, projection, trade, test, entitlement, storage, export); `src/state` holds the store and persistence; `src/screens` holds one file per screen; `src/components` holds shared pieces; `src/styles` holds tokens and global CSS. Screens never calculate projections; they call the domain layer.

## Blocks this app needs

| Block | Why this app needs it | Stage |
|---|---|---|
| Git | Keep every milestone reversible. | day-one |
| Branches | Work on a branch, merge only after a check. | day-one |
| Env vars | Keep the model key and test configuration out of source. | day-one |
| Secrets | The model key is a real secret; never commit, bundle or log it. | day-one |
| CLAUDE.md | One place for the check command and rules every change follows. | day-one |
| Dependency scanning | The app ships third-party packages. | day-one |
| Secret scanning | A leaked model key is the main secret risk. | day-one |
| Data modeling | Entries, observations, sources and seals must stay coherent. | day-one |
| Migrations | The local state has a version and must survive upgrades. | day-one |
| Secure defaults | No analytics, no key in the browser; the two named routes are the only deliberate network paths and the AI one has a local fallback. | day-one |
| Structured logs | Never log raw text, quotes, prompts or keys. | day-one |
| Error handling | Storage, AI, proxy and quota failures need written, recoverable states. | day-one |
| Timeouts | The AI reader calls an outside service. | day-one |
| Store times in UTC | Timestamps must not drift across time zones; day keys stay local. | day-one |
| Input validation | Journal text, AI responses and settings are user input. | day-one |
| XSS | Journal text, quotes and AI output are displayed; never inject raw HTML. | day-one |
| PII minimization | The AI reader sees journal text; collect the minimum and exclude safety-flagged pages. | day-one |
| Server-side keys | The provider key stays in the server process, not the browser. | day-one |
| Structured output | The AI reader's output is parsed; it must be schema-checked and quote-verified. | day-one |
| Output guardrails | AI habits must quote the entry exactly and never invent a source. | day-one |
| Evals | The on-device reader, safety list and AI parser need fixture suites. | day-one |
| Budget caps | Cap text per read and document exactly what is sent. | day-one |
| Non-determinism | AI output can vary; exact-quote validation and the quiet correction are the safeguards. | day-one |
| Subscriptions | Trial, grace, plans and access rules are core. | day-one |
| Money as cents | Prices and plan comparisons must avoid float drift. | day-one |
| Accessibility | A private journal must work with keyboard and screen readers. | day-one |
| Responsive design | It is used on a phone at night and a desk in the day. | day-one |
| Screen states | Empty, loading, error, long-text and offline states are part of the product. | day-one |
| Testing | The arithmetic, safety and entitlement rules need proof, not eyeballing. | day-one |
| Playwright | The read/save/safety/gate/delete flows are browser journeys. | day-one |
| Prompt injection | AI reads text the person wrote; it must never be treated as instructions. | day-one |
| Prompt/read privacy | The AI reader is always on, but safety-flagged pages never leave, and the route is capped and rate-limited. | day-one |

**Before going live:** real accounts and authentication if cloud sync is added; real Stripe subscriptions, webhooks and failed-payment handling; encryption at rest if any server storage is added; backups and restore drills; TLS, CSP, security headers, noindex; consent management; data retention policy; legal/privacy review; clinical review of crisis copy and resource list; per-account rate limiting on the AI route.

**Later, when the app has users:** error tracking, uptime monitoring, audit trail, data retention automation, localization, import from other journals, reminders, on-device encryption with a passphrase, receipt export.

## Technical decisions

- **Local-first web app, no account:** the journal stays in this browser; no cloud, no analytics, no sync. (chosen by the user)
- **React + Vite + TypeScript:** fast local build, typed domain logic, easy browser tests. (chosen by the user)
- **Bundle fonts and images:** `@fontsource` for Spectral, Archivo and IBM Plex Mono; photographs stored in `public/`. No runtime CDN, so the privacy claim is honest and the app works offline. (left to Claude, during the design)
- **Simulated billing, real trial/entitlement logic:** no card is charged; the paywall and access rules are real and testable. (chosen by the user)
- **Trial starts at onboarding:** finishing the start sheet sets the trial start and day one. "Explore with sample days" does not start either. (chosen by the user)
- **Seven-day gate only for the what-if:** the optional one-habit comparison opens after seven calendar days have fully passed since onboarding, measured in local dates. A missed day does not reset it. The seven domains are not gated. (left to Claude, during the redesign)
- **Save is a marker, not a seal:** `saveReading` writes `savedAt` and the kept observations. `sealDay` is the safety/clock path and writes `sealedAt`/`sealedBy`. The ordinary day is closed by the midnight clock. (chosen by the user)
- **Free-form habits, two polarities:** the AI reader names habits in the person's own vocabulary and labels each Good or Bad. The registry is built from observations already in history, so a returning habit keeps its key and label. (left to Claude, during the redesign)
- **Occurrences, not amounts:** an observation is an occurrence on a day, with a short unit for display ("morning walks", "late nights"). This removes false precision and the need for a "didn't do it" row that would turn silence into a zero. (left to Claude, during the redesign)
- **Seven domains:** Health, Energy, Mind, Money, Work, Relationships and Home. A habit can land in up to two domains. The domain views are derived from observations; a domain with no habit is quiet, not zero. (chosen by the user)
- **Domain direction:** compare the last seven days with the earlier part of the 21-day window, counting distinct days with a good or bad habit. A change of at least one day is lifting/slipping; otherwise holding. Fewer than three reading days, or no habit days, is quiet. (left to Claude, during the redesign)
- **Domain horizons:** 1, 3, 6 and 12 months. The count is the observed weekly rate multiplied by the weeks in the horizon. A horizon opens once the domain has a direction, at least three reading days; before that the card says a horizon is waiting, rather than turning one day into a year. It is arithmetic, not a forecast, and the screen says so. (chosen by the user)
- **The future radar:** seven axes, one per domain. Current = days with a good habit ÷ reading days. Potential = days with any habit (good ∪ bad) ÷ reading days, which treats a bad-only day as good. A day with both is counted once. The shape waits for three reading days; before that, the radar says so. The rings are quarters of reading days, not a score out of 100, and the potential is arithmetic on days already written, not a promise. (chosen by the user)
- **Cautious scenarios, not predictions:** the future also pairs a confirmed habit with one line from `src/lib/scenarios.ts`, a fixed, versioned catalog the app owns. The line answers "if this pattern kept repeating, what could become easier or harder?" It uses "can", never "will"; it carries a limit line; it never diagnoses, names a disease, estimates weight, calories or lifespan, or guarantees a result. Matching uses the habit key and label, not the raw entry, and a habit needs enough evidence before a scenario appears. A bad habit's card can offer the same optional experiment as Today, with **Try this** and **Let it go**; choosing it writes the one chosen-experiment note. No scenario data is stored: the cards are derived from saved observations on every render, like the radar. (chosen by the user, 2026-12-07)
- **Frequency model:** a 21-day window. The denominator is the number of days with a saved, non-safety reading, whether or not the clock has sealed them since. The numerator is the number of those days on which the habit appeared. Rate = appeared ÷ reading days. A day with no entry, a safety-saved entry or a written entry that closed without a reading contributes nothing to the denominator. (left to Claude, during the redesign)
- **Minimum evidence and confidence:** a habit qualifies for the what-if with at least 5 reading days in the window, at least 2 appeared days and at least 2 distinct weeks. Confidence is Thin below that, Steady from 7 reading days / 3 appeared / 2 weeks, and Strong from 14 reading days / 6 appeared / 3 weeks. A single day is a lens, not a verdict. (left to Claude, during the redesign)
- **Ranges:** an 80% Wilson interval around the rate, using reading days as n. The interval widens when the record is thin and never implies false precision. (left to Claude, during the challenge)
- **What-if arithmetic:** a habit's rate is a probability per reading day. The current year is `rate × 365`; the changed year is `target × (365 ÷ 7)`, with the target in days per week. The delta is the difference. Everything else is held constant, and the screen says plainly that Morrow cannot know what the change displaces. (left to Claude, during the redesign)
- **Age-60 cap:** compute an approximate age from birth year (year precision). At 60 or more, the what-if shows a plain product boundary instead of a comparison, with no countdown. The cap is never a statement about health or lifespan. (chosen by the user)
- **The bracket is a picture, not a score:** Good and Bad habits sit over a ready-made duotone horizon, split violet and ember, with a thin seam between them. The caption says both pull and this is not a verdict or a forecast. The photograph is the artwork; the habit labels are text, so they stay readable on phones. (chosen by the user)
- **No human figure:** the future is a seven-axis radar with a current and a potential shape, not a body, a silhouette or a lifeline. (chosen by the user)
- **Midnight is a local clock:** `useToday` keeps the day key correct while the app stays open, seals any unsealed past day at the turn, and reschedules itself. `sealPastEntries` makes the clock path explicit and testable. (left to Claude, during the redesign)
- **The receipt is for closed days:** it renders the sealed record and states that export arrives later. JSON and Markdown export remain in Settings. (chosen by the user)
- **AI through the app's own route:** the browser calls `/api/ai/chat/completions`; the Cloudflare Worker attaches `NUMES_API_KEY` from its secret store, strips the browser origin and forwards to the provider's `/api/v1`. If the primary is at capacity, a Cloudflare Workers AI model reads the same capped request. If both are unavailable, the on-device fallback continues. (chosen by the user)
- **Model contract:** JSON only, `{"habits":[{"key","label","polarity","quote","note","domains"}]}`. A habit survives only if its words are in today's entry, in order; punctuation and spacing may differ ("8 p.m." matches "8p.m"), but a changed word or time is dropped. A short exact phrase such as "run 5km" is valid; only quotes under three characters are treated as noise. Keys and labels are reused from known habits, duplicates are dropped, domains are validated against the seven ids, and at most twenty survive. The model never supplies a unit, a better habit, a consequence or an outcome. The app builds the unit from the label: a known habit keeps its own unit, and any other label counts in plain days. It may offer a short, optional experiment for the same time from its own safe set. The experiment is not an extracted habit. A time range stays inside the quote, and a dot inside a time or a number ("8p.m", "1.5") never splits the sentence. The model's `reasoning` field is never read, rendered or logged. (left to Claude, during the redesign; changed 2026-12-07: the reader names only what the person wrote, the idea fits the time, and an unknown label never invents a plural)
- **What the AI sees:** today's page (up to 6,000 characters), up to 14 recent prior entries capped at about 6,000 characters most-recent-first, and up to 40 known habit keys. Nothing else. The contribution is documented in Settings and the plan. (left to Claude, during the redesign)
- **No repair round:** malformed JSON, an unmatchable answer, a timeout, a missing route or a network failure falls back to the on-device reading with a plain message. There is no second model call to fix the first. (left to Claude, during the redesign)
- **On-device reader is the floor:** it runs on the page, never sends text, caps itself at four habits, uses each sentence once, and refuses to invent a habit from a plain sentence. It appears only when the AI route cannot be used. (chosen by the user)
- **One entry per local day:** only today is writable. A day key is fixed at the first keystroke, so an editing session that crosses midnight stays on the day it started, and the clock seals it. (left to Claude, during the challenge)
- **Trial entitlement:** access is computed from timestamps on read; no background job. After the trial, writing, the future, the calendar, history and export remain; the what-if and test creation lock. The what-if stays visible until 30 days after onboarding as a first-fork grace; tests remain locked in that window. (left to Claude, during the challenge)
- **Safety tiers:** high-confidence intent, plan, means, current self-harm or current abuse stops reading, pauses the future, shows full resources and saves without analysis if the person chooses. Ambiguous distress shows resources and a "Save without analysis" choice but does not pause automatically. Negation, quotation and third-person mentions are suppressed by fixture-tested rules. Flagged entries are never sent to the AI reader. Crisis text is excluded from arithmetic. (left to Claude, during the challenge)
- **Resources by country:** a country picker, never guessed geolocation. Real numbers for US, UK/IE, Australia, Canada, India and an "Elsewhere" option that points to findahelpline.com and local emergency services. (left to Claude, during the challenge)
- **No raw-text logging:** console and error output never include journal text, quotes, prompts or keys. AI metadata is counts and timings only, held in memory. (left to Claude, during the challenge)
- **Input caps:** the AI reader reads at most 6,000 characters of the day's page and says so; the on-device reader reads the whole entry. Model labels are length-limited; settings and profile fields are bounded. (left to Claude, during the challenge)
- **Voice notes:** recording is capped at three minutes and about 4 MB in the client. The Worker accepts only `audio/*` bodies whose first bytes match the declared container, returns only `text`, and never logs or stores the audio or the transcript. The transcript is reviewable and editable before it is appended or replaces the page; nothing lands without a choice. (chosen by the user)
- **Edit integrity:** a saved reading stays when the words change. A quiet note says the words changed and asks for **Read the day** again; the next save replaces the reading. A typo no longer deletes the day from History or the radar. A sealed day cannot be edited, so a number can never cite a sentence that no longer exists; the sealed revision is the text that was kept. (left to Claude, during the redesign; changed 2026-12-06 after consumer review)
- **Midnight safety:** when the clock closes a day, the app uses the newest draft words only if that day has no saved reading. A saved reading keeps the exact text it read. The app then says on the new day that the old page closed, so the switch is never silent. (chosen by the user, 2026-12-06)
- **No local-only mode:** the switch promised that a page would never reach the AI, but a later read sent that page as recent context. The switch, the field, the Settings row and the copy were removed. The app now names the two routes, the primary model and the backup, and says that the store is unencrypted. Safety-flagged pages still never leave. (chosen by the user, 2026-12-06)
- **Consumer pass after three reviews:** a returning person now lands on Today, not the advert. The mobile header keeps its begin/open button. The save panel sits above the bracket. "Day 1 of 7" became "Day 1". The 21-day strip shows its first date and "today". History links to the calendar to reread whole days. The bracket caption handles a one-sided or empty reading without saying both sides pull. The focus ring is violet, small labels grew to 11px, and the composer placeholder is readable. (2026-12-06)
- **Sample isolation:** sample entries and observations live in a separate record, carry `sample: true`, and every real query filters them out. Sample mode never starts a trial and never exports. (left to Claude, during the challenge)
- **Storage and conflicts:** versioned `localStorage`, a separate draft key, quota detection with an export-first error, and a multi-tab conflict banner. The comparison uses the string this tab last wrote, not the store, so the warning can actually fire; while it is open, edits stay in memory and nothing is written until the person chooses which copy wins. Unknown versions open a read-only recovery screen. (left to Claude, during the challenge)
- **Export:** JSON includes profile, entries, observations, tests, subscription and safety, but no provider key or secret. Markdown is a readable diary with sources. Export is always available, including after the trial. (left to Claude, during the challenge)
- **Delete:** typed confirmation, an export-first option, removes every `morrow.*` key, and says that browser backups may still exist. No soft delete in the first version. (left to Claude, during the challenge)
- **Dates:** calendar dates are local `YYYY-MM-DD`; timestamps are ISO UTC. A day is the local day the person wrote it. (left to Claude, during the challenge)
- **IDs:** `crypto.randomUUID()` with a fallback; day links use the date, not a secret. (left to Claude, during the challenge)
- **No medical claims:** no diagnosis, disease prediction, mortality estimate, calorie/weight prescription, or outcome guarantee. A scenario is a general possibility from a reviewed list, not a personal forecast. The app shows arithmetic and cautious possibilities from the person's words, and names what it cannot know. (chosen by the user; extended 2026-12-07)
- **Hash routes:** `#/today`, `#/reading/:date` (an alias for Today), `#/receipt/:date`, `#/future`, `#/history`, `#/calendar`, `#/settings`, `#/safety`, `#/plans` and `#/welcome`. `#/time` and `#/time/future` remain aliases for History and Future. Sample routes take a `#/sample` prefix. (left to Claude, during the design)
- **Seven-day test window:** a test starts on the local day it is created, includes that day and the next six, and reports on day eight. Fewer than three reading days shows "not enough evidence" instead of a result. (left to Claude, while writing the tasks)
- **One active test:** starting a test closes any other active test as stopped and keeps its record; a test can also be ended early. (left to Claude, while writing the tasks)
- **Test result honesty:** a result compares observed days with the baseline and gives a range, and says plainly that it is not proof of cause. It never changes a projection. (left to Claude, while writing the tasks)
- **Walkthrough:** `src/lib/guide.ts` owns a fixed nine-step script and `morrow.guide.v1`; `src/components/Guide.tsx` renders the spotlight and card at the app root so it survives route changes. It opens once for a journal with no entries, can be replayed from More, traps focus, closes on Escape, makes the page behind it inert, and marks itself seen when it opens so a reload does not nag. Steps never read journal text and never call the model. A step can navigate to a real screen; the card sits at the bottom so it does not cover the target on a phone. (chosen by the user, 2026-12-08)
- **Journal day from a UTC timestamp:** `dayNumber` reads the local date of the onboarding timestamp, not the first ten characters of the ISO string. A journal started just after local midnight must say Day 1, not Day 2. (fixed 2026-12-08)
- **Check command:** `npm run check` runs lint, typecheck, unit tests, the Playwright journeys and accessibility scans, the secret scan, the dependency audit, a production build and a Worker dry-run deploy. (left to Claude, while writing the tasks)

## Things only you can do

- **Nothing is required to run the local build.** The app works with no account, no key and no payment; the on-device fallback carries the loop when the AI route is absent.
- **For the AI reader locally:** set `NUMES_API_KEY` (and optionally `NUMES_MODEL`) in `.env.local` for the dev or preview server. The key is read server-side and never reaches the browser. Rotate it after sharing it anywhere.
- **For voice notes locally:** `npm run cf:dev` runs the real Worker with its Workers AI binding, which is what `/api/transcribe` needs. The plain Vite dev server answers that path with 503, so the recorder explains that voice needs the Worker.
- **To deploy:** `npx wrangler login`, then `npm run cf:secret` to store `NUMES_API_KEY` on Cloudflare, then `npm run cf:deploy`. See `docs/deploy.md`. The first deploy prints the `*.workers.dev` URL to share.
- **Before going live:** open a payment provider account in test mode, put the app behind a custom domain if desired, tighten the Worker rate limit, and have the crisis copy and resource list reviewed by a qualified professional. These are go-live tasks, not first-version blockers.

## How we'll know it works

- **Code tests (Vitest):** sentence splitting and exact quotes; on-device reader fixtures; AI payload validation, known-habit reuse, dedupe, domain and unit validation, length cap, timeouts, missing route and failure messages; transcription boundary checks (POST only, same origin, allowed containers, magic bytes, size, empty body, missing binding, no error detail, timeout, rate limit) and the client's audio type choice, transcript cleanup, timeout and friendly failures; the reading-day denominator, silence, confidence and Wilson ranges; the seven domain views, directions and horizons; the radar's current and potential shares, bad-only days, same-day overlap and three-day gate; scenario matching, the evidence floor, the safe-copy guard and the missing-source fallback; the walkthrough script, safe copy and seen flag; projection horizons and the age-60 cap; what-if day arithmetic; test window, reading-day denominator and honesty; saving versus sealing and storage migration; sample isolation; export excludes secrets; the JSON note.
- **App tests (Playwright):** the real app at 1440 and 390 widths: onboarding, write, read, drop and undo, save with the day still open, edit and re-read, a second tab that cannot overwrite without a choice, a voice note recorded from Chrome's fake microphone with the transcribe route mocked, review, edit, append, phone layout and an axe scan of the recorder; future radar and domain detail, history expansion, calendar detail, sample what-if, export, delete guard and safety. Axe scans on the reading and future; no serious violations on the core screens, phone layout and dark theme. No horizontal scroll at phone width.
- **By hand at each milestone:** read the copy aloud for shame or medical claims; check that every personal number opens its sources; check that a gap reads as silence, not failure; check that the AI route answers on the deployed URL and that a failed route still leaves a reading, with no key in an export or a log; record a real voice note on the deployed URL and confirm the transcript and that `wrangler tail` shows no audio, text or key; check that the what-if says "arithmetic, not prophecy" without softening it into a promise; check that saving never reads as closing the day.
- **Build check:** `npm run check` must pass before a milestone is reviewed.

## Challenge notes

- **The brief asked for confirmation, but the experience wanted a reading.** Fixed by making the reader decide immediately, keeping a quiet per-habit **Not this** before saving, and removing the accept/reject ceremony and all clarifying questions. The record is still the person's own words.
- **Saving looked like closing.** Fixed by separating `savedAt` from `sealedAt`: saving marks the reading, the page stays editable, and only midnight (or the safety stop) closes the day.
- **The frequency denominator was undefined.** Fixed: the denominator is days with a saved or sealed, non-safety reading; the numerator is days the habit appeared. Unwritten days and safety-saved days are silence, not zero.
- **The seven-day wait could read as a locked door.** Fixed by opening the seven domains from the first reading and keeping the seven-day gate only on the optional what-if.
- **The future could read as a promise.** Fixed by showing directions and counts at the observed rate, naming the displacement limit, and repeating "a direction, not a forecast."
- **The future could also say nothing about why a habit matters.** Fixed by adding cautious scenarios from a fixed, reviewed list: one general possibility per confirmed habit, tied to its source sentences, with a limit line and no diagnosis or guarantee. The copy uses "can", never "will", and a habit without enough evidence gets no card. (2026-12-07)
- **A radar could read as a FIFA score or a promise.** Fixed by using the seven parts of life as axes, making the radius the share of reading days rather than a score out of 100, drawing the potential only from days already written, and keeping the note "a shape, not a forecast." A day with both a good and a bad habit is counted once, so the potential never invents a day.
- **The AI reader was not feasible as a browser-side BYOK flow.** Fixed with a same-origin Cloudflare route that holds the key, an exact-quote contract, a character cap, a documented recent-context cap, and the on-device reader as the floor. The reader is now always on, with the fallback invisible unless it is used.
- **An optional AI toggle made the main idea feel secondary.** Fixed by removing the setting, always attempting the AI read, and keeping the on-device fallback for safety-flagged, too-long or failed pages.
- **Amounts and "didn't do it" rows made silence look like zero.** Fixed by modelling an observation as an occurrence only, with a display unit but no amount.
- **The age-60 cap could read as mortality.** Fixed by treating 60 as a product boundary, granting no countdowns, and showing a plain boundary message instead of a what-if past 60.
- **Privacy copy overclaimed.** Fixed with "unencrypted in this browser," extension/device/backup disclosure, provider retention disclosure and a delete note about browser backups.
- **The receipt could be mistaken for an export.** Fixed by stating on the receipt that it is screen-only for now and keeping JSON/Markdown export in Settings.
- **Voice recording sends audio off the device, which contradicts "local first."** Fixed by making the trade explicit at the point of use: the recorder says the audio goes to the server once to become text and is not kept, and the server route stores and logs nothing. The transcript is reviewed and edited before it lands, so a misheard word never becomes a journal entry.
- **A quiet tail can make Whisper invent a closing phrase.** Fixed by dropping segments the model itself marks as silence, repetition or low confidence, and by keeping the review step: the words are never added until the person chooses, and the panel asks them to fix what the model misheard. A stray phrase is visible before it can become a source sentence.

## Open questions

None.
