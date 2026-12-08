# Design: Morrow

## Direction
Morrow speaks in the visual language of **VANA** (findyourvana.com): a black field, cream ink, a living violet field, one ember accent, gigantic uppercase grotesque headlines, and sections that behave like a printed editorial spread rather than a SaaS dashboard. The welcome page is the full expression: a fixed procedural gradient, a three-screen-tall hero, justified uppercase statements, giant blurred word lists, outlined editorial cards, full-bleed duotone photography, phone previews, a hairline FAQ and a monumental footer.

The app is the same system at full strength: one black field with the same violet bloom and ember edge, a three-item top navigation (`Today`, `Future`, `More`), oversized page titles, pill controls and a deliberately short path through each screen. There is no paper mode; a light surface would break the one voice. It should still feel like a private journal published by a small, confident studio — not a medical product, not a wellness brand, and not a generic dashboard.

The daily loop is now a conversation with the day: a prompt, a rounded composer, an inline reading, a table of habits, a convergence bracket and a save that leaves the page open. The future is a seven-axis radar with a violet current shape and a cream dashed potential shape, plus a small set of cautious scenario cards beneath the domain detail, not a body, a chart or a promise. Rounded surfaces and hairlines carry the structure; there are no boxy dashboard panels.

## References
The remix target is VANA at `https://findyourvana.com/` (the `#microdose` section in particular). The visual grammar borrowed is: black and cream, electric violet and ember, uppercase display type, editorial scale, full-bleed duotone photography, outlined rounded panels, blur-on-scroll word lists, and a fixed sound control. No VANA code, shaders, photographs, logos, copy or fonts are copied.

VANA uses **Basis Grotesque**. Morrow uses **Archivo** as the closest bundled grotesque; the substitution is deliberate and disclosed. The hero gradient is original WebGL, written for Morrow. The photograph remains the Unsplash horizon already used by the project (`photo-1500534314209-a25ddb2bd429`), re-tinted in CSS rather than replaced with VANA's portrait.

## Colours
| Name | Value | Used for |
|---|---|---|
| `--vana-ink` | `#010101` | The page field and type on cream |
| `--vana-cream` | `#fffcf6` | Type on ink and primary fills |
| `--vana-purple` | `#7101ff` | The living accent: hero light, active states, focus, Good |
| `--vana-purple-deep` | `#432772` | Deep gradient shadow |
| `--vana-violet` | `#ac54ff` | Gradient highlight, quiet emphasis, Good details |
| `--vana-orange` | `#ff5c00` | Today, one point of attention, Bad, primary warning |
| `--vana-red` | `#a2040c` | Safety and destructive actions only |
| `--vana-gray` | `#ccc4b9` | Warm neutral |

The app reuses the existing semantic tokens (`--paper`, `--ink`, `--line`, `--moss`, `--sun`, `--clay`) and maps them onto this palette in `src/styles/vana.css`; `src/styles/app-skin.css` finishes the app screens. The app is dark only. Purple marks Good, lifting and active light; orange marks Bad, slipping and today; red remains reserved for safety, pause and deletion.

## Typography
- **Archivo** for everything: display, interface, buttons, metadata and journal prose. Weights 400/500/600. Headlines are uppercase, tight (`-0.04em` to `-0.065em`) and set at editorial scale.
- **Spectral** and **IBM Plex Mono** remain bundled but are no longer used by the VANA layer; they are available if a future screen needs a literary quotation or tabular annotation.
- Page titles: `clamp(3rem, 5.8vw, 6.2rem)`, line-height `0.86`.
- Welcome hero: `clamp(4.2rem, 10.4vw, 10.4rem)`, line-height `0.8`.
- Composer writing: `clamp(1.25rem, 2vw, 1.6rem)`, 1.45.
- Small labels: 11px uppercase, `0.09em` tracking. Body prose: 16–17px, 1.45–1.5 line-height.
- Nothing essential drops below 11px; 16px is the minimum for form text on phone.

## Spacing and shape
The existing 4px-rooted scale stays. Page gutters are 40px on desktop, 24px on tablet and 18px on phone; the app content stops at 1500px, the reading measure at 1240px, the daily column at 920px.

Cards and panels are generous: 20–40px radii, 1px cream or black outlines, transparent or near-transparent fills. The composer is a 30px-radius card with a violet wash; the domain detail is a 30px-radius card; the save panel is 24px. Buttons are pills, uppercase, with a 48px minimum height and a 44px touch target everywhere. Shadows are removed; separation comes from hairlines, scale and the gradient. No 90-degree boxes and no dense grid of panels.

## Components
| Components | How it works |
|---|---|
| Preloader | A black first-paint cover with the Morrow wordmark and a small percentage at its shoulder. It advances with document readiness, then lifts away with a 1.15s blur/fade. Reduced motion uses a short opacity fade. The body stays scroll-locked until it is gone. |
| Aurora | A fixed full-viewport WebGL field: layered FBM noise, a moving violet bloom, a dark vignette and grain. Knobs: `tone` (purple/ember/rose/night), `speed`, `intensity`. Falls back to the CSS radial gradient when WebGL is unavailable. |
| Welcome navigation | Fixed top bar: `MORROW` wordmark, section links, outlined CTA. On phone it collapses to wordmark + `MENU`, which opens a full-height black sheet with giant section links and the begin CTA. |
| Sound toggle | Fixed bottom-left on Welcome only. Off by default; a quiet WebAudio drone when pressed. No network, no autoplay. |
| Hero | Four-line uppercase statement, staggered left/right, a 300px justified uppercase intro and a scroll marker. |
| Text break | One justified uppercase paragraph, right-aligned to a 1080px measure. |
| Word list | Sticky `[THE LOOP]` / `[THE FUTURE]` label, giant words that blur and fade by viewport position, then four or three small justified descriptions. |
| Editorial cards | Outlined 40px-radius panels on the gradient, staggered, `01`–`03`, with a short uppercase headline and a tiny justified paragraph. |
| Photo band | Full-bleed horizon, CSS duotone in ember or violet; credit bottom-left. |
| Feature | `[ONE DAY]` / `[THE JOURNAL]` label, giant gradient text, and a 360px justified note set at 50% width. |
| Phone previews | Original HTML mini-screens inside a phone shell: Today, Reading, History and Calendar. No screenshots or third-party assets. |
| Download / CTA | A full-width outlined rounded bar; becomes the primary journal entry point. |
| FAQ | Hairline accordion with `+` that rotates to `×`; native `<details>` for keyboard behaviour. |
| Footer | Monumental `MORROW` wordmark, journal/trust/begin columns, local-first note. |
| App shell | Fixed top bar with the wordmark, a pill nav (`Today`, `Future`, `More`), one quiet contextual link, and a full-height `More` sheet for History, Calendar, Settings, Plans, Support and **Walkthrough**. |
| Walkthrough | A fixed, keyboard-first tour. Four dim panels leave a transparent hole around the real target, with a hairline violet ring and a soft glow. The card sits at the bottom, aligned near the target, on desktop and as a bottom sheet on phone: `Walkthrough` eyebrow, step count, short headline, one plain paragraph, optional Good/Bad demo chips, a hairline progress row, then **Skip**, **Back** and **Next** (or **Back to today**). The card is above the shade, never above the target's meaning. Focus stays in the card; Escape closes; reduced motion removes the rise. |
| App buttons | Pill controls: cream fill on ink for the one primary action, outlined secondary, violet hover, red outline for safety. Uppercase 11px labels. |
| App chips | Pill outlines, uppercase 10–11px; violet for Good/lifting, orange for Bad/slipping/today, red for safety, cream for holding. |
| App fields | Transparent ground, 1px outline, 9px radius, 52px height, 16px text; violet focus ring. |
| Composer | A 30px-radius card with a violet wash and a hairline foot. Huge Archivo writing, a word count and a cream pill **Read the day** with a dark circular arrow. A round outlined microphone button sits beside the count; it opens the voice note. Focus brightens the border to violet. |
| Voice note | A panel inside the composer with a violet bloom at its top-left. Idle: a 64px violet record disc, **Start recording**, the three-minute limit, and a shield line saying the audio goes to the server once to become text and is not kept. Live: a 104px dark waveform canvas drawn from the microphone, a mono timer pill, a pulsing violet dot, Pause and a cream **Stop and transcribe**. Working: one spinner and a plain sentence. Review: a large editable transcript, **Add to the page**, **Replace the page** behind an ember confirmation, and **Record again**. Errors: an ember-outlined panel with one plain cause and one retry. Everything is 44px, the panel never scrolls sideways at 390px, and reduced motion stops the pulse, the spinner and the waveform animation. |
| Sent page | The same words after sending: a 26px-radius card with an `Edit` control, the text, and a hairline meta row (words, reader). It keeps the page present while the reading sits below. |
| Reading strip | An honest inline loading row: three pulsing violet dots and a sentence that says the AI reader is reading the page. If the route cannot be used, the strip gives way to a plain note and the on-device fallback reading. Reduced motion stops the pulse. |
| Habit table | Two lanes, Good and Bad, split by a hairline. One row per habit: a glowing dot, the label, the unit, the exact sentence with the matched words marked, and a quiet **Not this** / **Undo**. No boxes around rows. A correction after saving brings the save panel back, so the stored reading only changes on purpose. A bad habit can show one optional experiment for the same time, chosen from the app's short safe set: late scrolling offers **Choose a time to put the screen away**, late gaming offers **Choose a time to stop gaming**, late sleep offers **Choose a time to wind down**. The line says **One thing you could try** and **Optional. Choose it only if it fits you.** The experiment carries a violet **Work on this** pill; the chosen row says **Your chosen experiment** and offers **Let it go**. If no safe experiment fits, none and no **Work on this** appear, and the lane says Morrow will not force one. The Bad lane ends with one quiet line: one small experiment may fit the moment, only the person can choose it, and it makes no promise about what will happen. |
| Target note | A 24px-radius note above the reading and above the future field: a violet left edge, a small `YOUR TARGET` label, the chosen idea in violet display type, one line naming the old habit and the start date, one line saying the idea is for that time and not advice, one line of evidence, a quiet fine line and a **Let it go** control. The evidence counts only saved reading days and keeps a silent day separate. When today's reading is visible but not saved, a violet line asks for the save. On Today the note links to the future field. One target at a time. |
| Bracket | A ready-made photographic artwork: the horizon, split into a violet **Good** half and an ember **Bad** half by a thin seam. The habit pills sit on the art, dark and translucent, Good right-aligned toward the seam and Bad left-aligned toward it. The caption says both pull only when both sides hold a habit, and always says this is not a verdict or a forecast; a small Unsplash credit sits at the bottom right. Pills are text, so labels stay readable on phones. |
| Save panel | A 24px-radius panel at the foot of the reading. Before saving: **Save this reading**, a note that saving only marks the reading and the clock closes the day. After saving: the time, the open-until-midnight note, **See the future** and **Edit the page**. |
| Domain radar | A seven-axis radar on a square stage: faint rings at quarter shares, thin axes, a violet **Current** polygon (the share of reading days with a good habit) and a cream dashed **Potential** polygon (the same days if bad-only days were good). Each axis ends in a text button with the short domain name, so the picture has words behind it and the whole radar is keyboard navigable. The legend names Current, Potential and Quiet; a caption says the rings are quarters of reading days, and a note says potential adds no days that were not written. On desktop the radar sticks while the detail card scrolls. |
| Domain detail | A rounded card beside the radar: domain name, direction word, one-line evidence, a Current/Potential day-count pair, the habits with units and rates, a 2×2 horizon grid for 1/3/6/12 months, the caveat, and a `<details>` list of source sentences. When the domain is quiet, the grid gives way to one line saying a horizon opens after three reading days; one day is a lens, not a direction. |
| Scenario cards | Inside the domain detail, under the habits: a quiet `What this could mean` head with the note **A possibility, not a prediction**, then one rounded card per confirmed habit. Each card has a lane word, a short title, one conditional line ("Regular movement can make everyday physical tasks feel easier…"), the habit's appeared/reading-day count, a smaller limit line saying what the journal cannot see, and — for a Bad habit — one optional experiment with a 44px **Try this** pill (or **Let it go** when it is chosen) and **Optional. Not advice.** Violet left edge for a Good habit, ember for a Bad one. A closing fine line says the list is general, not a forecast or a diagnosis. No card for a one-off sentence or an unreviewed habit. |
| What-if | A `<details>` under the future. The summary is a large line (`What if one habit changed?`) with a `+` that rotates. Inside: the habit picker, the target slider, two rate cards with rolling digits, the fork field, the caveat and the seven-day test. |
| History story | One column, no side-by-side lanes. A written lead describes the three weeks: reading days, the habit that comes back most, and the Good/Bad split. Then the 21-day strip. Then Good and Bad sections, each habit a `<details>` line with its name, a plain sentence (named on N of M reading days, most recent day), a 21-day mark strip and every source sentence. The confidence word moves inside the open line as a short sentence, so nothing reads as a column of scores. |
| Receipt | A monospace tear-off on a perforated sheet for a closed day: brand, date, prompt, word count, closed time and by whom, reader provenance, both lanes with quotes, and the screen-only note. |
| Calendar cell | 16px radius, hairline border, dashed gap, orange/violet today, cream written dot, red safety dot. |
| Safety page | The same black field with a restrained violet/ember light, oversized crisis numbers, large resource cards, fixed action bar. It must stay quieter and clearer than the marketing pages. |

## Screens
| Screen | Expression |
|---|---|
| Welcome | Full VANA remix: fixed aurora, hero, text break, word list, three cards, ember photo, one-day feature, future list, violet photo, journal feature, four phone previews, change cards, FAQ, footer, sound toggle. |
| Start sheet | The same black field and violet light: monumental `START YOUR JOURNAL.`, two fields, consent, cream primary button. |
| Today — write | Ink page, oversized rotating prompt, a 920px column, the composer card and word count. No second panel. |
| Today — reading | The sent page, the inline loading strip, the Good/Bad table, the bracket, and the save panel. A chosen target shows as a violet note above the reading. The page stays on the same route. A saved reading returns on reopen with its time. |
| Future | Oversized `WHERE THE DAYS COULD LEAD.`, a seven-axis radar with current and potential shapes, a selectable domain card with current/potential day counts, cautious scenario cards, and horizons, the chosen-experiment note above the field, and the optional what-if in a `<details>`. Paused state is a clay banner, not a wall. |
| History | Oversized `HISTORY.`, a written story card, a 21-day strip, Good and Bad thread sections of expandable habit lines, and one footer action to the future. |
| The what-if | Oversized `CHANGE ONE LINE.`, habit picker, target control, the draggable fork field, two rate cards with rolling digits, the delta, and the arithmetic caveat. Before the gate it shows the gate; without access it shows the paid boundary. |
| Calendar | Oversized month, hairline grid, detail card with quotes and sources. |
| Settings | Rounded section cards in a quiet side nav, oversized section titles, outlined fields, export/delete and plan. No appearance controls; the app is always the landing's dark field. |
| Safety | The black field with restrained violet/ember light, oversized crisis headline, country filter, large phone numbers, resource cards, pause/resume. |
| Plans | Oversized `THE JOURNAL STAYS YOURS.`, two outlined plan cards, annual in ember, demo checkout clearly labelled. |

## Motion
- The aurora drifts slowly; it stops under `prefers-reduced-motion`.
- Word lists are driven by one rAF loop: each word's blur, alpha, lift and scale lerp toward a smoothstep of its distance from the viewport centre, so scrolling never snaps between states. Reduced motion shows them sharp and static.
- The two full-bleed photo bands drift 42px against the page with the same lerped rAF treatment.
- Sections fade and lift 26px on first view; reduced motion disables it.
- Menus slide in from the right; reduced motion disables the animation.
- The reading strip's three dots pulse while the AI reads; reduced motion holds them steady.
- Habit rows and the bracket rise 12px and fade in once, staggered by 40ms; reduced motion shows them immediately.
- The selected radar axis brightens to violet and its label goes cream; the polygons, rings and other axes stay still.
- The what-if seam follows the pointer with no easing while dragging; the two rate cards count up over 600ms with a short stagger. Reduced motion jumps to the final value.
- The receipt tears in from the reading with a 260ms opacity/translate lift; reduced motion uses a plain fade.
- The walkthrough card rises 10px with a 220ms fade; the spotlight moves with a scroll or resize, and reduced motion removes the rise.
- The voice note slides in 6px and fades over 220ms; its pulse, spinner and waveform stop under reduced motion, and the waveform is drawn once, static.
- No parallax on journal text, no autoplay audio, no motion that blocks reading.

## Words
The voice does not change with the skin. It stays plain, specific and unhurried: "Read the day", "Save this reading", "Not this", "Undo", "The last 21 days", "Where the days could lead", "What if one habit changed?", "This is arithmetic, not prophecy." It also says "A possibility, not a prediction" for a scenario, "One thing you could try" for an optional experiment, and "Your chosen experiment" for the one the person kept. A scenario says "can", never "will", and always names what the journal cannot see. The app says "silence" for a gap and "not enough evidence yet" for a thin record. It never says streak, missed, failed, clean, dirty, cheat day, or "your data tells us". Habits are labelled **Good** and **Bad**; people never are. Numbers are spoken as arithmetic, never as a score, and no screen softens a number into a promise. Saving is never described as closing: the page stays open until midnight. The radar says **Current**, **Potential** and **Quiet**; its rings are quarters of reading days, never attributes or ratings. The AI reader is spoken of as always on, with the on-device fallback as a quiet floor, never as a setting to switch.

## Do and don't
- Keep the huge type rare: one display statement per screen, then quiet rows.
- Keep violet as light, the active state and the Good/lifting lane; keep orange for Bad, slipping, today and attention; keep red for safety only.
- Keep the aurora behind the content, never over it; keep text on a stable dark field.
- Keep quotes next to every derived number.
- Keep the safety screen calmer and more legible than the marketing pages.
- Don't copy VANA's copy, photographs, logos, shader or font files.
- Don't add app-store badges or a newsletter form; Morrow has no app and collects no email.
- Don't let a phone screen show two competing primary actions.
- Don't draw a body, a silhouette, a lifeline or a medical chart. The future is a radar of parts, not a person.
- Don't let saving look like closing; the clock is the only thing that closes a day.

## Where the values live
- `src/styles/vana.css` is the VANA layer: tokens, app overrides, landing sections, phone previews and responsive rules.
- `src/styles/app-skin.css` is the final app finish: the violet/ember field, pill navigation and controls, the composer, the habit table, the bracket, the future radar and the save panel.
- `src/styles/design.css` remains the structural base; `src/styles/app.css` holds the older daily-loop structure (page, receipt, calendar, what-if) and its responsive rules. The History story lives in `app-skin.css`.
- `src/components/Aurora.tsx`, `SoundToggle.tsx`, `AppPreview.tsx`, `SmoothWords.tsx`, `ParallaxPhoto.tsx`, `Preloader.tsx` and `Shell.tsx` hold the marketing behaviour.
- `src/components/HabitTable.tsx`, `Bracket.tsx`, `DomainField.tsx`, `WhatIf.tsx`, `ForkField.tsx`, `RollingNumber.tsx` and `MarkedText.tsx` hold the daily-loop behaviour; `src/lib/useToday.ts` owns the midnight clock. `src/components/VoiceRecorder.tsx` holds the recorder panel and its canvas waveform; `src/lib/transcribe.ts` owns the audio limits, MIME choice and the Worker call.
- The old mockups in `docs/design/screens/` are historical; the live app and this document are now the visual source.

## Decisions
- 2026-12-04 — Remixed the visual language of VANA's `#microdose` experience: ink/cream, electric violet, ember, oversized uppercase Archivo, fixed aurora, editorial sections, outlined cards, duotone photography, phone previews, hairline FAQ, monumental footer. The content, code, shader and assets are original to Morrow.
- 2026-12-04 — The app is dark only, on the landing's black field. The Paper/Ink/Device switch and the stored theme field were removed; a light surface would split the product in two.
- 2026-12-04 — Replaced the four-item top bar with `Today`, `Time` and `More`; Calendar, Settings, Plans and Support live in the More sheet. One quiet contextual link may sit on the right.
- 2026-12-04 — Added a procedural WebGL aurora with `speed`, `intensity` and `tone` knobs, plus a CSS fallback. It respects reduced motion and pauses when the tab is hidden.
- 2026-12-04 — Added a quiet optional WebAudio drone on Welcome only; it is off by default and stops on unmount.
- 2026-12-04 — Added the VANA-style first-paint preloader: black field, centered wordmark, small percentage, then a blurred lift. It is mounted once at the app root, not on hash navigation.
- 2026-12-04 — Kept the clay/red safety language and the "not medical care" boundaries; VANA's calm confidence is a visual reference, not a clinical claim.
- 2026-12-04 — Built the daily loop as five surfaces with one job each: the page (write), the reading (Good/Bad lanes with exact quotes), the receipt (closed record), history (21 days, two lanes, expandable sources) and the what-if (one habit, two rates, one year).
- 2026-12-04 — Replaced the 21-day habit table with a ledger: two lanes split by one hairline, one line per habit, 21 day-marks, an appeared/reading-day count and a native `<details>` source list. It reads as a ledger, not a dashboard.
- 2026-12-04 — Replaced the horizon axis and future pages with the what-if: a split field, a draggable seam, a 0–7 half-step target, two rate cards with rolling digits, and the line *This is arithmetic, not prophecy.*
- 2026-12-04 — Made the reading immediate: no accept/reject ceremony, no clarifying questions, and a quiet per-habit **Not this** with **Undo**.
- 2026-12-04 — Set the receipt in monospace on a perforated sheet; it is the only place the product looks like a machine wrote it, and it is deliberately screen-only.
- 2026-12-04 — Unified the journal screens with the landing page: one fixed violet/ember field, pill navigation and controls, rounded surfaces, a single-column reading, and a ledger without a side card. The theme store and the separate menu button were removed.
- 2026-12-05 — Replaced the separate reading route with an inline reading on Today: prompt, rounded composer, send, honest loading, Good/Bad table, bracket, save. The route stays `#/today`, and a saved reading returns on reopen.
- 2026-12-05 — Split saving from sealing. `Save this reading` marks the reading and keeps the page editable until midnight; the clock (or the safety stop) closes the day. All "you can't edit this after submitting" copy was removed.
- 2026-12-05 — Added the convergence bracket: Good and Bad pills flank one abstract glowing node with a thin orbit. It is HTML/CSS, not SVG, so labels stay readable on phones; the caption says both pull and this is not a verdict.
- 2026-12-05 — Replaced the bracket's drawn node with a ready-made photographic artwork: the horizon split violet on the Good side and ember on the Bad side, joined by a thin seam. The pills are translucent text over the art, and a small Unsplash credit sits at the edge. No SVG and no ball; the two halves share one horizon.
- 2026-12-05 — Replaced the future fork with a seven-domain constellation: Health, Energy, Mind, Money, Work, Relationships, Home around one point, each with a direction and 1/3/6/12-month arithmetic. No human figure.
- 2026-12-05 — Replaced the constellation with a seven-axis radar like a player card: the violet **Current** shape is the share of reading days with a good habit; the cream dashed **Potential** shape treats a bad-only day as good. The rings are quarters of reading days, the labels use the short domain names, and the radar sticks while the detail card scrolls on desktop.
- 2026-12-05 — The potential counts days, not habits. A day that held both a good and a bad habit is already in the current shape and is counted once. The shape waits for three reading days, so one day never becomes a full polygon. The copy says "a shape, not a forecast" and "it adds no days you did not write."
- 2026-12-05 — Kept the one-habit fork as an optional `<details>` what-if inside Future, with its seven-day gate, paid access check and age-60 boundary intact.
- 2026-12-05 — Renamed `Time` to `History` and made the top bar `Today`, `Future`, `More`. History, Calendar, Settings, Plans and Support live in More. `#/time` and `#/time/future` remain aliases.
- 2026-12-05 — A quiet domain shows a waiting line instead of a horizon. The 1/3/6/12-month grid waits for three reading days, so one day is never multiplied into a year.
- 2026-12-05 - The sample's today page stays open with a saved reading so the daily loop can be seen end to end; past sample days stay closed. A counterfactual correction after saving returns the save panel instead of silently changing the stored reading.
- 2026-12-06 - Removed the AI on/off setting. The AI reader is the main loop; the on-device reading is the invisible floor for safety-flagged, too-long or failed pages. Settings explains what leaves the browser and checks the connection.
- 2026-12-06 - Added the Cloudflare Worker that serves the built app and answers `/api/ai/chat/completions`, with a server-held key, boundary validation, a token cap, a per-isolate limiter, no-store responses and a local fallback. Static assets carry CSP, frame denial, no-referrer and noindex headers. A Workers AI backup answers when the primary provider is at capacity.
- 2026-12-06 - Added voice notes to the composer: a round mic button opens a panel with a violet record disc, a live canvas waveform drawn from the microphone, a mono timer, pause/resume, a review textarea and append/replace. The recording is capped at three minutes; the transcript is editable before it lands. A second Worker route, `/api/transcribe`, sends one audio body to Cloudflare's Whisper model and returns only text.
- 2026-12-06 - Consumer pass: the save panel moved above the bracket, so the photo is the closing image and not a gate. A returning person lands on Today. The mobile header keeps its begin/open button. The 21-day strip has endpoint dates. Small labels rose to 11px, the focus ring is violet, and the bracket caption only says "both pull" when both sides exist.
- 2026-12-07 - The reader stopped inventing habits. The model returns a key, a label, a lane, an exact quote, a note and domains, and nothing else. The app builds the unit from the label: a known habit keeps its own unit, and any other label counts in plain days, so "Slept at 2 in the morning" can never become "morning sessions". A bad habit gets one optional idea from the app's short safe set, fitted to the same time.
- 2026-12-07 - The idea now fits the time. A good habit from another part of the day was a poor substitute: "Woke up at 7am" is no help against scrolling at 2am. Late scrolling now offers **Sleep instead of the screen**, late gaming offers **Sleep instead of gaming**, and late sleep offers **Lights out earlier**. The idea is not an extracted habit and is still marked **An idea for that time. Not advice.** If no safe idea fits, none is shown.
- 2026-12-07 - History became a story. The written lead sits in a violet card, then the 21-day strip, then single-column Good and Bad thread sections. Each habit is one openable line: name, named/read count, most recent day, mark strip, and every source sentence. The two-lane ledger and its confidence chips are gone.
- 2026-12-07 - The future gained cautious scenarios. Each domain detail can show one rounded card per confirmed habit, drawn from the fixed list in `src/lib/scenarios.ts`: a short title, one conditional line about what a repeated pattern could make easier or harder, the evidence count, and a limit line. The cards use a violet or ember edge by lane, never a score. The screen says "A possibility, not a prediction", and the what-if keeps its arithmetic caveat. The optional experiment replaced "idea"/"target" copy so it reads as the person's choice, not advice.
- 2026-12-07 - Today's intro and reading heading were rewritten for venting: the composer invites the day as it arrived, the reading is titled `What Morrow noticed.`, and an entry with no habits says the app will not invent a pattern. Good/Bad remain labels on habits only.
- 2026-12-08 - Added the first-run walkthrough. It spotlights the real top bar, composer, Read button, save panel, radar, scenario block and More button; the lane step shows two small Good/Bad chips inside the card because the reading is not on screen yet. The card is bottom-anchored, keyboard-trapped and skippable, and More carries a permanent **Walkthrough** entry. The tour writes no journal text and stores only its seen flag.
- 2026-12-08 - The app now reads the local day from a UTC onboarding timestamp, so a journal started just after local midnight shows Day 1 rather than Day 2.
