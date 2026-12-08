import { copyFileSync, cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const screensDir = join(here, "screens");
mkdirSync(screensDir, { recursive: true });

const icons = {
  today: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M3 16.5h14M5 16.5V9l5-4.5L15 9v7.5M8 16.5v-4h4v4"/></svg>`,
  time: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M2.5 10h15M10 5.5V14M15 7.5l2.5 2.5L15 12.5"/></svg>`,
  calendar: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12" rx="0.5"/><path d="M3 8h14M6.5 3v3M13.5 3v3"/></svg>`,
  settings: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14"/><circle cx="7" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="13" cy="10" r="1.5" fill="currentColor" stroke="none"/><circle cx="8" cy="14" r="1.5" fill="currentColor" stroke="none"/></svg>`,
};

const nav = [
  ["today", "Today", "today.html", icons.today],
  ["time", "Time", "time.html", icons.time],
  ["calendar", "Calendar", "calendar.html", icons.calendar],
  ["settings", "Settings", "settings.html", icons.settings],
];

function rail(active) {
  return `<aside class="rail">
  <a class="brand" href="today.html" aria-label="Morrow, today">
    <span class="brand__mark" aria-hidden="true"></span>
    <span class="brand__name">Morrow</span>
  </a>
  <nav class="rail__nav" aria-label="Main">
    ${nav
      .map(
        ([key, label, href, icon]) =>
          `<a class="nav-link" href="${href}" ${active === key ? 'aria-current="page"' : ""}><span class="nav-link__dot" aria-hidden="true"></span>${label}</a>`,
      )
      .join("\n    ")}
  </nav>
  <div class="rail__foot">
    <p class="rail__note">Stored in this browser.<br>Not encrypted at rest.</p>
    <a class="link link--quiet" href="settings.html#privacy">Privacy</a>
  </div>
</aside>`;
}

function mobileNav(active) {
  return `<nav class="mobile-nav" aria-label="Main, phone">
  ${nav
    .map(
      ([key, label, href, icon]) =>
        `<a href="${href}" ${active === key ? 'aria-current="page"' : ""}>${icon}<span>${label}</span></a>`,
    )
    .join("\n  ")}
</nav>`;
}

function appPage({ slug, active, crumbs, actions, content, states, title }) {
  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>${title} · Morrow mockup</title>
  <script>try{var t=localStorage.getItem("morrow-mockup-theme");if(t)document.documentElement.dataset.theme=t;else if(matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.dataset.theme="dark";}catch(e){}</script>
  <link rel="stylesheet" href="design.css">
  <link rel="stylesheet" href="mockup.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="app-shell">
    ${rail(active)}
    <main class="main" id="main">
      <div class="topbar">
        <a class="brand brand--small topbar__brand" href="today.html" aria-label="Morrow, today">
          <span class="brand__mark" aria-hidden="true"></span>
          <span class="brand__name">Morrow</span>
        </a>
        <span class="topbar__crumbs">${crumbs}</span>
        <div class="topbar__actions">${actions}</div>
      </div>
      ${content}
    </main>
  </div>
  ${mobileNav(active)}
  <section class="state-board" aria-label="Other states for this screen">
    <div class="state-board__head">
      <h2 class="state-board__title">Other states</h2>
      <p class="state-board__note">The main screen is above. These pieces show only what changes in each state; the frame is already on screen.</p>
    </div>
    <div class="state-grid">${states.join("")}</div>
  </section>
  <div class="mockup-bar" role="group" aria-label="Mockup controls">
    <a class="mockup-bar__link" href="../index.html">All screens</a>
    <button class="mockup-bar__button" type="button" data-theme-toggle>Dark</button>
  </div>
  <script src="mockup.js"></script>
</body>
</html>`;
}

function statePiece(label, content, wide = false, full = false) {
  return `<div class="state-piece${wide ? " state-piece--wide" : ""}${full ? " state-piece--full" : ""}">
  <div class="state-piece__label">${label}</div>
  ${content}
</div>`;
}

function standalonePage({ title, content, states }) {
  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>${title} · Morrow mockup</title>
  <script>try{var t=localStorage.getItem("morrow-mockup-theme");if(t)document.documentElement.dataset.theme=t;else if(matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.dataset.theme="dark";}catch(e){}</script>
  <link rel="stylesheet" href="design.css">
  <link rel="stylesheet" href="mockup.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  ${content}
  <section class="state-board" aria-label="Other states for this screen">
    <div class="state-board__head">
      <h2 class="state-board__title">Other states</h2>
      <p class="state-board__note">The main screen is above. These pieces show only what changes in each state.</p>
    </div>
    <div class="state-grid">${states.join("")}</div>
  </section>
  <div class="mockup-bar" role="group" aria-label="Mockup controls">
    <a class="mockup-bar__link" href="../index.html">All screens</a>
    <button class="mockup-bar__button" type="button" data-theme-toggle>Dark</button>
  </div>
  <script src="mockup.js"></script>
</body>
</html>`;
}

/* ------------------------------------------------------------------ */
/* Welcome                                                             */
/* ------------------------------------------------------------------ */

const welcome = `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>Welcome · Morrow mockup</title>
  <script>try{var t=localStorage.getItem("morrow-mockup-theme");if(t)document.documentElement.dataset.theme=t;else if(matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.dataset.theme="dark";}catch(e){}</script>
  <link rel="stylesheet" href="design.css">
  <link rel="stylesheet" href="mockup.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <main id="main" class="welcome">
    <section class="welcome__panel">
      <header class="welcome__top">
        <a class="brand" href="../index.html" aria-label="Morrow design home">
          <span class="brand__mark" aria-hidden="true"></span>
          <span class="brand__name">Morrow</span>
        </a>
        <a class="welcome__top-link" href="time.html">Look at a sample future</a>
      </header>

      <div class="welcome__body">
        <span class="eyebrow welcome__eyebrow">A private journal with a time axis</span>
        <h1 class="welcome__title">
          <span>Write a few</span>
          <span>honest lines.</span>
          <span>See what they</span>
          <span>add up to.</span>
        </h1>
        <p class="welcome__lede">Morrow finds the habits inside your own words, shows you the sentence each one came from, and holds the future as arithmetic &mdash; not a verdict.</p>
        <div class="welcome__actions">
          <a class="btn btn--primary" href="today.html">Begin a journal</a>
          <a class="btn btn--secondary" href="time.html">Look at a sample future</a>
        </div>
        <p class="welcome__terms">7 days free &middot; no card &middot; stored only in this browser</p>
      </div>

      <footer class="welcome__foot">
        <span>Private by default. Not medical care.</span>
        <span>No account &middot; no server &middot; no analytics</span>
      </footer>
    </section>

    <aside class="welcome__photo" aria-label="Layered mountain ridges fading into a pale dawn sky">
      <img src="morrow-horizon.jpg" alt="Layered mountain ridges fading into a pale dawn sky">
      <span class="welcome__photo-label">Morrow &middot; Almanac No. 1</span>
      <span class="welcome__horizon" aria-hidden="true"></span>
      <div class="welcome__slip">
        <div class="welcome__slip-label">A line from yesterday</div>
        <p class="welcome__slip-quote">&ldquo;I <mark>walked to the market</mark> after lunch, then <mark>read for twenty minutes</mark> before bed.&rdquo;</p>
        <div class="welcome__slip-meta">
          <span class="chip chip--moss">2 habits</span>
          <span>2 sources &middot; 20 min each</span>
        </div>
      </div>
      <div class="welcome__photo-caption">
        <span>Photograph &middot; Unsplash</span>
        <span>One day is a lens, not a verdict</span>
      </div>
    </aside>
  </main>

  <section class="state-board" aria-label="Other states for this screen">
    <div class="state-board__head">
      <h2 class="state-board__title">Other states</h2>
      <p class="state-board__note">The first screen is the whole welcome. These pieces show the start sheet and the sample mode without repeating the hero.</p>
    </div>
    <div class="state-grid">
      ${statePiece(
        "Start sheet",
        `<h3>Start your journal.</h3>
        <p>No account. No card for seven days. The trial starts when you finish this sheet.</p>
        <div class="stack" style="margin-top:16px">
          <label class="field"><span class="field__label">Name, if you want one</span><input class="input" value="Mara"></label>
          <label class="field"><span class="field__label">Birth year, optional</span><input class="input" value="1972" inputmode="numeric"><span class="field__help">Used only to stop the future at 60. Year precision.</span></label>
          <label class="check-row"><input type="checkbox" checked><span>I understand Morrow is not medical care and this browser store is not encrypted.</span></label>
          <button class="btn btn--primary" type="button">Start my 7 days</button>
        </div>`,
      )}
      ${statePiece(
        "Sample mode",
        `<div class="banner"><div class="banner__content"><span class="banner__title">You are looking at sample days.</span><span class="banner__body">This is not your journal. Sample data stays separate and never starts the trial.</span></div></div>
        <p style="margin-top:14px">A sample future is a way to see the whole shape before writing.</p>
        <a class="btn btn--secondary" href="time.html">Open the sample future</a>`,
      )}
      ${statePiece(
        "Privacy disclosure",
        `<h3>Before you write.</h3>
        <p>Entries live in this browser, unencrypted. No server, no account, no analytics. Anyone with access to this device or its browser extensions may be able to read them. Export or delete everything from Settings.</p>
        <p style="margin-top:10px">The AI reader is off by default. If you turn it on, the entry you read is sent to the provider you configure, under their retention policy. Local-only entries are never sent.</p>`,
        true,
        true,
      )}
    </div>
  </section>

  <div class="mockup-bar" role="group" aria-label="Mockup controls">
    <a class="mockup-bar__link" href="../index.html">All screens</a>
    <button class="mockup-bar__button" type="button" data-theme-toggle>Dark</button>
  </div>
  <script src="mockup.js"></script>
</body>
</html>`;

/* ------------------------------------------------------------------ */
/* Today                                                               */
/* ------------------------------------------------------------------ */

const today = appPage({
  slug: "today",
  active: "today",
  crumbs: "Today",
  actions: `<span class="chip chip--sun">Trial &middot; 5 days left</span><a class="btn btn--secondary btn--sm" href="plans.html">Plans</a>`,
  title: "Today",
  content: `<div class="page">
  <div class="page-header__row today-head">
    <div>
      <span class="eyebrow">Day 12 of the last 21</span>
      <h1 class="page-title">Today, in your own words.</h1>
      <p class="lede">A few honest lines are enough. Morrow will show you what it found and wait for your call.</p>
    </div>
  </div>

  <div class="today-layout">
    <section class="journal" aria-label="Today's journal entry">
      <div class="journal__head">
        <span class="journal__date">Thursday, 3 December 2026</span>
        <span class="chip">Draft saved 14:06</span>
      </div>

      <div class="journal__sheet">
        <div class="journal__prompt">No prompt to perform for</div>
        <textarea class="journal__input" aria-label="Today's entry" spellcheck="false">I walked to the market after lunch, then read for twenty minutes before bed. I didn't drink. Slept badly, woke up early anyway.</textarea>
        <div class="journal__foot">
          <label class="local-toggle">
            <span class="switch"><input type="checkbox" aria-label="Keep this entry local only"><span class="switch__track"></span></span>
            <span class="local-toggle__copy"><strong>Keep this entry local only</strong><span>Away from the AI reader. Morrow's on-device reader still works.</span></span>
          </label>
          <span class="journal__count">38 words &middot; 172 characters</span>
        </div>
      </div>

      <div class="journal__actions">
        <a class="btn btn--secondary" href="reading.html">Save writing only</a>
        <a class="btn btn--primary" href="reading.html">Find the habits</a>
      </div>
    </section>

    <aside class="today-aside" aria-label="Context for today">
      <div class="aside-card">
        <span class="aside-card__title">The last three weeks</span>
        <div class="mini-strip" aria-hidden="true">
          ${Array.from({ length: 21 }, (_, i) => {
            const written = [0, 1, 3, 4, 6, 8, 9, 11, 12, 14, 15, 17, 18, 20].includes(i);
            return `<span class="mini-tick ${written ? "mini-tick--written" : ""}"></span>`;
          }).join("")}
        </div>
        <div class="mini-strip__caption"><span>21 days ago</span><span>today</span></div>
        <p class="aside-card__body">12 days written. 9 days of silence. Silence is not a zero.</p>
        <a class="link link--moss" href="time.html">See what the days add up to</a>
      </div>

      <div class="aside-card">
        <span class="aside-card__title">A test is running</span>
        <p class="aside-card__body">Walk &middot; 5 days a week. Day 3 of 7. One written day with the habit so far.</p>
        <a class="link link--moss" href="time.html">Open the test</a>
      </div>

    </aside>
  </div>
</div>`,
  states: [
    statePiece(
      "Existing entry, confirmed",
      `<div class="banner"><div class="banner__content"><span class="banner__title">Today's habits are confirmed.</span><span class="banner__body">Walk 20 min, read 20 min, no alcohol, woke early. Editing the text will void these and ask for a new reading.</span></div></div>
      <p style="margin-top:12px">The day is saved. The numbers on Now and Future already include it.</p>`,
      true,
    ),
    statePiece(
      "Future paused",
      `<div class="banner banner--clay"><div class="banner__content"><span class="banner__title">The future is paused.</span><span class="banner__body">You can keep writing. The future will wait until you choose to resume it.</span></div></div>
      <a class="btn btn--secondary" href="safety.html">Open support</a>`,
    ),
    statePiece(
      "Storage is full",
      `<div class="banner banner--clay"><div class="banner__content"><span class="banner__title">This browser could not save the entry.</span><span class="banner__body">Your draft is still in the text box. Export a copy now, then make room in this browser.</span></div></div>
      <button class="btn btn--primary" type="button">Export everything</button>`,
    ),
    statePiece(
      "Draft restored",
      `<div class="banner banner--quiet"><div class="banner__content"><span class="banner__title">An unsaved draft was restored.</span><span class="banner__body">It was written at 23:58 yesterday. The day key stays on the day you started writing.</span></div></div>`,
      true,
    ),
  ],
});

/* ------------------------------------------------------------------ */
/* Reading                                                             */
/* ------------------------------------------------------------------ */

const reading = appPage({
  slug: "reading",
  active: "today",
  crumbs: "Today &middot; Check what I found",
  actions: `<span class="chip topbar__hide-sm">On-device reader</span><a class="link link--quiet" href="today.html">Back to writing</a>`,
  title: "Check what I found",
  content: `<div class="page page--wide">
  <div class="page-header__row">
    <div>
      <span class="eyebrow">Thursday, 3 December &middot; One reading</span>
      <h1 class="page-title" style="margin-top:12px">Check what I found.</h1>
      <p class="lede" style="margin-top:14px">Two questions, then your call. Morrow will not save a habit you have not confirmed.</p>
    </div>
  </div>

  <div class="reading-grid">
    <section class="reading-entry" aria-label="Your entry with found phrases highlighted">
      <div class="reading-entry__text">
        I <span class="quote-highlight">walked to the market</span> after lunch, then <span class="quote-highlight">read for twenty minutes</span> before bed. I <span class="quote-highlight">didn't drink</span>. Slept badly, <span class="quote-highlight">woke up early</span> anyway.
      </div>
      <div class="reading-status" style="margin-top:26px">4 proposals &middot; 2 questions &middot; 3 confirmed</div>
      <div class="reading-status" style="margin-top:6px">Nothing in this entry left the browser.</div>
    </section>

    <aside class="reading-panel" aria-label="Questions and proposals">
      <div class="reading-panel__head">
        <div class="reading-panel__head-copy">
          <span class="reading-panel__count">Two questions</span>
          <h2 class="reading-panel__title">Only what is missing.</h2>
        </div>
        <span class="chip chip--moss">AI reader off</span>
      </div>

      <div class="question">
        <span class="question__label">Question 1 of 2</span>
        <p class="question__text">Did the walk happen today, or were you describing a usual pattern?</p>
        <div class="question__options">
          <label class="option"><input type="radio" name="q1" checked><span>Today</span></label>
          <label class="option"><input type="radio" name="q1"><span>A usual pattern</span></label>
          <label class="option"><input type="radio" name="q1"><span>Not sure</span></label>
        </div>
      </div>

      <div class="question">
        <span class="question__label">Question 2 of 2</span>
        <p class="question__text">About how long was the walk?</p>
        <div class="question__options">
          <label class="option"><input type="radio" name="q2"><span>10 min</span></label>
          <label class="option"><input type="radio" name="q2" checked><span>20 min</span></label>
          <label class="option"><input type="radio" name="q2"><span>30 min</span></label>
          <label class="option"><input type="radio" name="q2"><span>45 min</span></label>
        </div>
      </div>

      <div class="proposal">
        <div class="proposal__head">
          <span class="proposal__habit">Walk</span>
          <span class="chip chip--solid">Confirmed</span>
        </div>
        <p class="proposal__quote">&ldquo;I <mark>walked to the market</mark> after lunch&hellip;&rdquo;</p>
        <div class="proposal__meta">
          <span class="chip">Today</span>
          <span class="chip">20 min</span>
          <span class="confidence confidence--strong"><span class="confidence__dot"></span> Clear</span>
        </div>
        <div class="proposal__actions">
          <button class="btn btn--secondary btn--sm" type="button">Edit</button>
          <button class="btn btn--ghost btn--sm" type="button">Reject</button>
        </div>
      </div>

      <div class="proposal">
        <div class="proposal__head">
          <span class="proposal__habit">Read</span>
          <span class="chip chip--solid">Confirmed</span>
        </div>
        <p class="proposal__quote">&ldquo;&hellip;then <mark>read for twenty minutes</mark> before bed.&rdquo;</p>
        <div class="proposal__meta">
          <span class="chip">Today</span>
          <span class="chip">20 min</span>
          <span class="confidence confidence--strong"><span class="confidence__dot"></span> Clear</span>
        </div>
        <div class="proposal__actions">
          <button class="btn btn--secondary btn--sm" type="button">Edit</button>
          <button class="btn btn--ghost btn--sm" type="button">Reject</button>
        </div>
      </div>

      <div class="proposal">
        <div class="proposal__head">
          <span class="proposal__habit">Alcohol</span>
          <span class="chip chip--solid">Confirmed</span>
        </div>
        <p class="proposal__quote">&ldquo;I <mark>didn't drink</mark>.&rdquo;</p>
        <div class="proposal__meta">
          <span class="chip">Today</span>
          <span class="chip">Explicit no</span>
          <span class="confidence confidence--strong"><span class="confidence__dot"></span> Clear</span>
        </div>
        <div class="proposal__actions">
          <button class="btn btn--secondary btn--sm" type="button">Edit</button>
          <button class="btn btn--ghost btn--sm" type="button">Reject</button>
        </div>
      </div>

      <div class="proposal">
        <div class="proposal__head">
          <span class="proposal__habit">Wake early</span>
          <span class="chip">Pending</span>
        </div>
        <p class="proposal__quote">&ldquo;&hellip;<mark>woke up early</mark> anyway.&rdquo;</p>
        <div class="proposal__meta">
          <span class="chip">Today</span>
          <span class="chip">No amount</span>
          <span class="confidence confidence--steady"><span class="confidence__dot"></span> Likely</span>
        </div>
        <div class="proposal__actions">
          <button class="btn btn--primary btn--sm" type="button">Accept</button>
          <button class="btn btn--secondary btn--sm" type="button">Edit</button>
          <button class="btn btn--ghost btn--sm" type="button">Reject</button>
        </div>
      </div>

      <div class="reading-foot">
        <a class="btn btn--secondary" href="today.html">Save writing only</a>
        <a class="btn btn--primary" href="time.html">Save 3 confirmed habits</a>
      </div>
      <p class="reading-status">Questions left: 0 &middot; 1 proposal still open</p>
    </aside>
  </div>
</div>`,
  states: [
    statePiece(
      "Reading the entry",
      `<div class="reading-progress">
        <div class="reading-progress__track" aria-hidden="true"></div>
        <p class="reading-progress__copy">Reading on this device. Nothing has left the browser. This usually takes a moment.</p>
      </div>
      <div class="reading-status" style="margin-top:12px">Looking for habits and the exact sentence behind each one.</div>`,
      true,
    ),
    statePiece(
      "No habits found",
      `<h3>Nothing to count today.</h3>
      <p>That is allowed. The writing still counts as a written day, and you can add a habit from one of today's sentences.</p>
      <div class="cluster" style="margin-top:14px"><button class="btn btn--primary" type="button">Save writing only</button><button class="btn btn--secondary" type="button">Add a habit</button></div>`,
      true,
    ),
    statePiece(
      "AI reader unavailable",
      `<div class="banner banner--clay"><div class="banner__content"><span class="banner__title">The AI reader could not be reached.</span><span class="banner__body">The provider may block browser requests (CORS), the key may be invalid, or the request timed out. Nothing was lost. The on-device reading is ready.</span></div></div>
      <div class="cluster" style="margin-top:12px"><button class="btn btn--primary" type="button">Use the on-device reading</button><a class="link link--moss" href="settings.html#ai">Check AI settings</a></div>`,
    ),
    statePiece(
      "Local only",
      `<div class="banner"><div class="banner__content"><span class="banner__title">This entry is kept local only.</span><span class="banner__body">The AI reader did not see it. The on-device reader still found the habits. Turning the switch off later cannot recall text already sent.</span></div></div>`,
    ),
    statePiece(
      "Long entry",
      `<h3>6,000 characters is the AI reader's limit.</h3>
      <p>The on-device reader will read the whole entry. If the AI reader is on, it will read the first 6,000 characters and say so before sending. Nothing is silently truncated.</p>
      <button class="btn btn--secondary" type="button">Read with the on-device reader</button>`,
      true,
    ),
  ],
});

/* ------------------------------------------------------------------ */
/* Time                                                                */
/* ------------------------------------------------------------------ */

const time = appPage({
  slug: "time",
  active: "time",
  crumbs: "Time",
  actions: `<span class="chip chip--sun">Trial &middot; 5 days left</span><a class="btn btn--secondary btn--sm" href="plans.html">Plans</a>`,
  title: "Time",
  content: `<div class="page page--wide">
  <div class="page-header__row">
    <div>
      <span class="eyebrow">12 written days &middot; 3 weeks</span>
      <h1 class="page-title" style="margin-top:12px">The shape of the years ahead.</h1>
      <p class="lede" style="margin-top:14px">This is the last three weeks repeated, not a prediction. Every personal number opens the sentences it came from.</p>
    </div>
  </div>

  <div class="time-tabs" role="tablist" aria-label="Time views">
    <a class="time-tab" href="#" role="tab" aria-selected="false">Now</a>
    <a class="time-tab" href="#" role="tab" aria-selected="true">Future</a>
    <span class="mono faint" style="margin-left:auto">Updated just now</span>
  </div>

  <div class="future-wrap">
    <div class="future-head">
      <p class="future-assumption">If the last three weeks repeat: the current mix, held steady. A day you did not write is silence, not a zero. A day you wrote but did not mention a habit is also silence.</p>
      <span class="confidence confidence--steady"><span class="confidence__dot"></span> Steady evidence</span>
    </div>

    <div class="horizon" style="--progress: 60%" role="list" aria-label="Future horizons">
      <span class="horizon__line" aria-hidden="true"></span>
      <span class="horizon__fill" aria-hidden="true"></span>
      <button class="horizon__mark" type="button" role="listitem"><span class="horizon__dot"></span><span class="horizon__label">Jan 2027</span><span class="horizon__value">1 month</span></button>
      <button class="horizon__mark" type="button" role="listitem"><span class="horizon__dot"></span><span class="horizon__label">Mar 2027</span><span class="horizon__value">3 months</span></button>
      <button class="horizon__mark" type="button" role="listitem"><span class="horizon__dot"></span><span class="horizon__label">Jun 2027</span><span class="horizon__value">6 months</span></button>
      <button class="horizon__mark" type="button" role="listitem" aria-current="true"><span class="horizon__dot"></span><span class="horizon__label">Dec 2027</span><span class="horizon__value">1 year</span></button>
      <button class="horizon__mark" type="button" role="listitem"><span class="horizon__dot"></span><span class="horizon__label">Nov 2031</span><span class="horizon__value">5 years</span></button>
      <button class="horizon__mark" type="button" role="listitem"><span class="horizon__dot"></span><span class="horizon__label">Nov 2032</span><span class="horizon__value">Until 60</span></button>
    </div>
    <p class="horizon__note">The horizons are evenly spaced for reading, not drawn to scale. That is the edge of this product&rsquo;s view, not a statement about health or lifespan.</p>

    <div>
      <div class="future-row future-row--head" aria-hidden="true">
        <span>Habit</span><span>Now / week</span><span>At 1 year</span><span>Likely range</span><span>Source</span>
      </div>

      <div class="future-row">
        <div class="future-row__habit"><strong>Walk</strong><span>8 of 11 observed days &middot; Strong</span></div>
        <span class="future-row__current">4.1 / wk</span>
        <span class="future-row__value" data-label="At 1 year">214 walks</span>
        <span class="future-row__range" data-label="Likely range">168&ndash;242</span>
        <a class="future-row__source link link--moss" href="#sources-walk">8 sources</a>
      </div>

      <div class="future-row">
        <div class="future-row__habit"><strong>Read</strong><span>6 of 9 observed days &middot; Steady</span></div>
        <span class="future-row__current">3.6 / wk</span>
        <span class="future-row__value" data-label="At 1 year">188 days &middot; 69 h</span>
        <span class="future-row__range" data-label="Likely range">124&ndash;221 days</span>
        <a class="future-row__source link link--moss" href="#sources-read">6 sources</a>
      </div>

      <div class="future-row">
        <div class="future-row__habit"><strong>Alcohol</strong><span>3 of 10 observed days &middot; Steady</span></div>
        <span class="future-row__current">1.1 / wk</span>
        <span class="future-row__value" data-label="At 1 year">57 evenings</span>
        <span class="future-row__range" data-label="Likely range">28&ndash;88</span>
        <a class="future-row__source link link--moss" href="#sources-alcohol">3 sources</a>
      </div>

      <div class="future-row">
        <div class="future-row__habit"><strong>Wake early</strong><span>7 of 10 observed days &middot; Steady</span></div>
        <span class="future-row__current">3.8 / wk</span>
        <span class="future-row__value" data-label="At 1 year">198 mornings</span>
        <span class="future-row__range" data-label="Likely range">142&ndash;230</span>
        <a class="future-row__source link link--moss" href="#sources-wake">7 sources</a>
      </div>
    </div>

    <p class="future-note">The timeline stops at your age 60. That is the edge of this product's view, not a statement about health or lifespan. <a class="link link--moss" href="settings.html#you">Change birth year</a></p>

    <div class="sources" id="sources-walk">
      <details open>
        <summary>Sources for Walk <span class="mono faint">3 shown of 8</span></summary>
        <div class="source-list">
          <div class="source"><p class="source__quote">&ldquo;I walked to the market after lunch.&rdquo;</p><p class="source__meta">3 December &middot; 20 min &middot; confirmed by you</p></div>
          <div class="source"><p class="source__quote">&ldquo;Walked the long way home, maybe thirty minutes.&rdquo;</p><p class="source__meta">1 December &middot; 30 min &middot; confirmed by you</p></div>
          <div class="source"><p class="source__quote">&ldquo;No walk today, the rain never stopped.&rdquo;</p><p class="source__meta">28 November &middot; explicit no &middot; confirmed by you</p></div>
        </div>
      </details>
    </div>

    <div class="sources" id="sources-read">
      <details>
        <summary>Sources for Read <span class="mono faint">3 shown of 6</span></summary>
        <div class="source-list">
          <div class="source"><p class="source__quote">&ldquo;&hellip;then read for twenty minutes before bed.&rdquo;</p><p class="source__meta">3 December &middot; 20 min &middot; confirmed by you</p></div>
          <div class="source"><p class="source__quote">&ldquo;Read two chapters on the train, mostly not looking up.&rdquo;</p><p class="source__meta">29 November &middot; 35 min &middot; confirmed by you</p></div>
          <div class="source"><p class="source__quote">&ldquo;No reading. Fell asleep on the sofa instead.&rdquo;</p><p class="source__meta">24 November &middot; explicit no &middot; confirmed by you</p></div>
        </div>
      </details>
    </div>

    <div class="sources" id="sources-alcohol">
      <details>
        <summary>Sources for Alcohol <span class="mono faint">3 shown of 3</span></summary>
        <div class="source-list">
          <div class="source"><p class="source__quote">&ldquo;I didn't drink.&rdquo;</p><p class="source__meta">3 December &middot; explicit no &middot; confirmed by you</p></div>
          <div class="source"><p class="source__quote">&ldquo;Two glasses of wine with dinner.&rdquo;</p><p class="source__meta">27 November &middot; 2 drinks &middot; confirmed by you</p></div>
          <div class="source"><p class="source__quote">&ldquo;Beer after work with Sam. Just the one.&rdquo;</p><p class="source__meta">21 November &middot; 1 drink &middot; confirmed by you</p></div>
        </div>
      </details>
    </div>

    <div class="sources" id="sources-wake">
      <details>
        <summary>Sources for Wake early <span class="mono faint">3 shown of 7</span></summary>
        <div class="source-list">
          <div class="source"><p class="source__quote">&ldquo;Slept badly, woke up early anyway.&rdquo;</p><p class="source__meta">3 December &middot; before 6:30 &middot; confirmed by you</p></div>
          <div class="source"><p class="source__quote">&ldquo;Up at six, before the alarm.&rdquo;</p><p class="source__meta">30 November &middot; 6:00 &middot; confirmed by you</p></div>
          <div class="source"><p class="source__quote">&ldquo;Slept until nine. The morning was gone.&rdquo;</p><p class="source__meta">23 November &middot; explicit no &middot; confirmed by you</p></div>
        </div>
      </details>
    </div>

    <div class="trade">
      <div class="trade__head">
        <div>
          <span class="eyebrow">Preview only &middot; not saved</span>
          <h2 class="section-title" style="margin-top:10px">Change one habit.</h2>
        </div>
        <span class="confidence confidence--strong"><span class="confidence__dot"></span> Same three weeks</span>
      </div>

      <div class="trade__controls">
        <label class="field"><span class="field__label">Habit</span><select class="select"><option>Walk</option><option>Read</option><option>Alcohol</option><option>Wake early</option></select></label>
        <label class="field"><span class="field__label">Direction</span><select class="select"><option>More</option><option>Less</option></select></label>
        <label class="field"><span class="field__label">Target per week</span><input class="input" value="5.0 days" inputmode="decimal"></label>
      </div>

      <div class="trade__compare">
        <div class="compare-col">
          <span class="compare-col__label">Current mix at 1 year</span>
          <span class="compare-col__value">214 walks</span>
          <p class="compare-col__note">4.1 days a week. Read 188 days, alcohol 57 evenings, wake early 198 mornings.</p>
        </div>
        <div class="compare-col compare-col--changed">
          <span class="compare-col__label">With this one change</span>
          <span class="compare-col__value">261 walks</span>
          <p class="compare-col__note">5.0 days a week. Everything else held constant. Morrow cannot know what this displaces.</p>
        </div>
      </div>

      <p class="trade__note">This is arithmetic, not advice. A trade is not a verdict. If you want to test it, Morrow will read your writing for seven days; it will not ask for checkboxes.</p>

      <div class="cluster">
        <button class="btn btn--secondary" type="button">Save this preview</button>
        <button class="btn btn--primary" type="button">Start a 7-day test</button>
      </div>
    </div>
  </div>
</div>`,
  states: [
    statePiece(
      "Not enough evidence yet",
      `<div class="banner banner--quiet"><div class="banner__content"><span class="banner__title">One day is a lens, not a verdict.</span><span class="banner__body">You have 2 written days. A future needs at least 3 observed days across 2 weeks, and at least 3 written days. Keep writing, or look at a sample future.</span></div></div>
      <div class="cluster" style="margin-top:12px"><a class="btn btn--primary" href="today.html">Write today</a><a class="btn btn--secondary" href="time.html">Look at sample days</a></div>`,
      true,
    ),
    statePiece(
      "Now, the evidence",
      `<div class="now-head"><div><span class="eyebrow">The last 21 days</span><h3 class="section-title" style="margin-top:8px">What the days say.</h3></div><span class="confidence confidence--steady"><span class="confidence__dot"></span> Steady</span></div>
      <div class="day-strip" style="margin-top:14px" aria-hidden="true">
        ${Array.from({ length: 21 }, (_, i) => {
          const written = [0, 1, 3, 4, 6, 8, 9, 11, 12, 14, 15, 17, 18, 20].includes(i);
          const observed = [0, 1, 4, 6, 8, 9, 11, 12, 15, 17, 20].includes(i);
          return `<span class="day-tick ${observed ? "day-tick--observed" : written ? "day-tick--written" : ""} ${i === 20 ? "day-tick--today" : ""}"></span>`;
        }).join("")}
      </div>
      <div class="day-strip__legend"><span><i class="legend-mark"></i> written</span><span><i class="legend-mark legend-mark--gap"></i> silence</span><span><i class="legend-mark legend-mark--safety"></i> safety-saved</span></div>
      <div class="habit-list" style="margin-top:12px">
        <div class="habit-row"><span class="habit-row__name">Walk</span><span class="habit-row__detail">8 of 11 observed days</span><div class="habit-bar" style="--value:59"><div class="habit-bar__fill"></div></div><div class="habit-row__figures"><strong>4.1 / wk</strong><span>28 min avg</span></div></div>
        <div class="habit-row"><span class="habit-row__name">Read</span><span class="habit-row__detail">6 of 9 observed days</span><div class="habit-bar" style="--value:51"><div class="habit-bar__fill"></div></div><div class="habit-row__figures"><strong>3.6 / wk</strong><span>22 min avg</span></div></div>
        <div class="habit-row"><span class="habit-row__name">Alcohol</span><span class="habit-row__detail">3 of 10 observed days</span><div class="habit-bar" style="--value:16"><div class="habit-bar__fill"></div></div><div class="habit-row__figures"><strong>1.1 / wk</strong><span>3 evenings</span></div></div>
      </div>`,
      true,
    ),
    statePiece(
      "Age 60 has been reached",
      `<h3>The future view stops at 60.</h3>
      <p>That is a product boundary, not a comment on your health or lifespan. Your journal, the calendar and Now are still here. You can change or remove the birth year in Settings.</p>
      <a class="btn btn--secondary" href="settings.html#you">Change birth year</a>`,
    ),
    statePiece(
      "No birth year",
      `<h3>The age cap is off.</h3>
      <p>Without a birth year, Morrow shows all six horizons and cannot stop at 60. Add a birth year in Settings to turn the cap on. It uses the year only, so age is approximate.</p>
      <a class="btn btn--secondary" href="settings.html#you">Add a birth year</a>`,
    ),
    statePiece(
      "The trial ended",
      `<div class="banner banner--quiet"><div class="banner__content"><span class="banner__title">The future is part of the paid journal.</span><span class="banner__body">Writing, calendar, Now, history and export stay free. Your first-future grace keeps the future open until you have seen one, or 30 days after sign-up.</span></div></div>
      <a class="btn btn--primary" href="plans.html">See plans</a>`,
      true,
    ),
  ],
});

/* ------------------------------------------------------------------ */
/* Calendar                                                            */
/* ------------------------------------------------------------------ */

const writtenDays = new Set([2, 3, 5, 6, 9, 10, 12, 13, 16, 17, 19, 20, 23, 24, 26, 27, 30]);
const gapDays = new Set([4, 11, 18, 25]);
const safetyDays = new Set([9]);

function calCells() {
  const cells = [];
  const firstMonday = new Date(2026, 9, 26); // Monday 26 October 2026
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(firstMonday);
    d.setDate(firstMonday.getDate() + i);
    const inMonth = d.getMonth() === 10;
    const day = d.getDate();
    const written = inMonth && writtenDays.has(day);
    const gap = inMonth && gapDays.has(day);
    const safety = inMonth && safetyDays.has(day);
    const selected = inMonth && day === 4;
    const classes = ["cal-cell"];
    if (!inMonth) classes.push("cal-cell--outside");
    if (written) classes.push("cal-cell--written");
    if (gap) classes.push("cal-cell--gap");
    if (safety) classes.push("cal-cell--safety");
    if (selected) classes.push("cal-cell--selected");
    const label = safety ? "Safety-saved" : written ? "Written" : gap ? "Gap" : "";
    cells.push(`<button class="${classes.join(" ")}" type="button" ${selected ? 'aria-pressed="true"' : ""} aria-label="${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}${label ? `, ${label}` : ""}">
      <span class="cal-cell__num">${day}</span>
      <span class="cal-cell__label">${label}</span>
      ${written || gap || safety ? '<span class="cal-cell__mark"></span>' : ""}
    </button>`);
  }
  return cells.join("\n");
}

const calendar = appPage({
  slug: "calendar",
  active: "calendar",
  crumbs: "Calendar",
  actions: `<a class="btn btn--secondary btn--sm" href="today.html">Back to today</a>`,
  title: "Calendar",
  content: `<div class="page page--wide">
  <div class="page-header">
    <div class="page-header__row">
      <div>
        <span class="eyebrow">The days you wrote</span>
        <h1 class="page-title" style="margin-top:12px">November 2026.</h1>
        <p class="lede" style="margin-top:14px">17 days written &middot; 1 saved without analysis &middot; 4 gaps. A gap is silence, not failure.</p>
      </div>
      <div class="page-header__aside">
        <span class="mono faint">Today is Thursday, 3 December</span>
      </div>
    </div>
  </div>

  <div class="calendar-layout">
    <section aria-label="November 2026 calendar">
      <div class="cal-toolbar">
        <span class="mono faint">Choose any day</span>
        <div class="cal-nav">
          <button class="btn btn--secondary" type="button" aria-label="Previous month">&larr;</button>
          <button class="btn btn--secondary" type="button" aria-label="Next month">&rarr;</button>
        </div>
      </div>

      <div class="cal-weekdays" aria-hidden="true">
        <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
      </div>
      <div class="cal-grid">
        ${calCells()}
      </div>
      <div class="cal-legend">
        <span><i class="legend-mark"></i> Written</span>
        <span><i class="legend-mark legend-mark--gap"></i> Gap &middot; silence</span>
        <span><i class="legend-mark legend-mark--safety"></i> Safety-saved</span>
      </div>
    </section>

    <aside class="cal-detail" aria-label="Selected day">
      <span class="cal-detail__date">Wednesday, 4 November 2026</span>
      <h2 class="cal-detail__title">No entry.</h2>
      <p class="cal-detail__empty">A gap is not failure. It is a day you did not write down. The arithmetic does not count it as a zero; it stays silence.</p>
      <a class="btn btn--secondary" href="today.html">Write today instead</a>
      <div class="source" style="margin-top:6px">
        <p class="source__quote">&ldquo;A missing day is silence, not a zero.&rdquo;</p>
        <p class="source__meta">How Morrow counts &middot; not a personal number</p>
      </div>
    </aside>
  </div>
</div>`,
  states: [
    statePiece(
      "A written day",
      `<span class="cal-detail__date" style="color:var(--ink-faint);font-family:var(--font-mono);font-size:.625rem;letter-spacing:.06em;text-transform:uppercase">Tuesday, 3 November 2026</span>
      <h3 style="margin-top:8px;font-family:var(--font-display);font-size:1.5rem;font-weight:300">A day with sources.</h3>
      <p style="margin-top:8px;color:var(--ink-soft);font-size:.8125rem;line-height:1.55">Walk 20 min &middot; read 20 min &middot; no alcohol. Each habit opens the exact sentence.</p>
      <div class="source" style="margin-top:14px"><p class="source__quote">&ldquo;I walked to the market after lunch.&rdquo;</p><p class="source__meta">Walk &middot; 20 min &middot; confirmed</p></div>`,
      true,
    ),
    statePiece(
      "Safety-saved day",
      `<div class="banner banner--clay"><div class="banner__content"><span class="banner__title">9 November was saved without analysis.</span><span class="banner__body">The writing is here. No habits were read and the day is not counted in the arithmetic. The future was paused.</span></div></div>
      <a class="btn btn--secondary" href="safety.html">Open support</a>`,
    ),
    statePiece(
      "No entries yet",
      `<h3>A calendar with room in it.</h3>
      <p>No days written this month. That is a beginning, not a failure. Write one honest line today.</p>
      <a class="btn btn--primary" href="today.html">Write today</a>`,
    ),
    statePiece(
      "Day with a long entry",
      `<p style="font-family:var(--font-display);font-size:1rem;line-height:1.6;color:var(--ink);margin:0">&ldquo;A long day. The kind that starts with a phone call and ends with the dishes still in the sink&hellip;&rdquo;</p>
      <p style="margin-top:8px">The full entry scrolls inside the day panel. Confirmed habits are listed below the text, not over it.</p>`,
      true,
    ),
  ],
});

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

const settings = appPage({
  slug: "settings",
  active: "settings",
  crumbs: "Settings &middot; You, the reader, privacy",
  actions: `<a class="link link--quiet" href="today.html">Back to today</a>`,
  title: "Settings",
  content: `<div class="page page--wide">
  <div class="page-header">
    <span class="eyebrow">What Morrow keeps</span>
    <h1 class="page-title" style="margin-top:12px">Settings.</h1>
    <p class="lede" style="margin-top:14px">What stays in this browser, what can leave it, and how to take it with you.</p>
  </div>

  <div class="settings-layout">
    <nav class="settings-nav" aria-label="Settings sections">
      <a href="#you" aria-current="true">You</a>
      <a href="#ai">AI reader</a>
      <a href="#privacy">Privacy</a>
      <a href="#plan">Plan</a>
      <a href="#appearance">Appearance</a>
    </nav>

    <div class="settings-content">
      <section class="settings-section" id="you">
        <div class="settings-section__head"><h2>You</h2><p>Only what the journal needs. Nothing is required except a start.</p></div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Name</strong><span>Used on the welcome-back line. Optional.</span></div>
          <div class="setting-row__control"><input class="input" value="Mara" aria-label="Name"></div>
        </div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Birth year</strong><span>Used only to stop the future at age 60. Year precision; no birthday is stored.</span></div>
          <div class="setting-row__control"><input class="input" value="1972" inputmode="numeric" aria-label="Birth year"><span class="field__help">Remove it to show all horizons. The cap is a product boundary, not a health estimate.</span></div>
        </div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Country for support</strong><span>Chooses the crisis and domestic-violence numbers shown. Never guessed.</span></div>
          <div class="setting-row__control"><select class="select" aria-label="Country for support"><option selected>United States</option><option>United Kingdom / Ireland</option><option>Australia</option><option>Canada</option><option>India</option><option>Elsewhere</option></select></div>
        </div>
        <div class="cluster"><button class="btn btn--primary" type="button">Save changes</button><span class="mono faint">Saved locally</span></div>
      </section>

      <section class="settings-section" id="ai">
        <div class="settings-section__head"><h2>AI reader</h2><p>Optional and off by default. This panel is what appears after you choose to turn it on; the on-device reader never sends text.</p></div>
        <div class="banner">
          <div class="banner__content"><span class="banner__title">Browser-only, with your own key.</span><span class="banner__body">Morrow calls the provider directly. The provider must allow browser requests (CORS). The key is stored unencrypted in this browser and is never included in an export.</span></div>
        </div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Use the AI reader</strong><span>When off, only the on-device reader runs.</span></div>
          <div class="setting-row__control"><label class="switch"><input type="checkbox" checked><span class="switch__track"></span><span class="mono">On</span></label></div>
        </div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Endpoint</strong><span>An OpenAI-compatible base URL. https:// only, except localhost.</span></div>
          <div class="setting-row__control"><input class="input" value="https://api.openai.com/v1" aria-label="AI endpoint"><span class="field__help">Changing the endpoint or model asks for consent again.</span></div>
        </div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Model</strong><span>The model name your provider expects.</span></div>
          <div class="setting-row__control"><input class="input" value="gpt-4o-mini" aria-label="AI model"></div>
        </div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>API key</strong><span>Never logged, never exported, never sent anywhere except your provider.</span></div>
          <div class="setting-row__control">
            <div class="key-input-wrap"><input class="input" type="password" value="sk-morrow-demo-key-7Q" aria-label="API key"><button class="btn btn--secondary btn--sm" type="button">Show</button></div>
            <span class="field__help">Stored unencrypted in this browser. Remove it on a shared device.</span>
          </div>
        </div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Consent</strong><span>I understand the entry I read with the AI reader is sent to this provider, under their retention policy. Local-only entries are excluded.</span></div>
          <div class="setting-row__control"><label class="check-row"><input type="checkbox" checked><span>Consent recorded 28 November 2026</span></label></div>
        </div>
        <div class="cluster"><button class="btn btn--secondary" type="button">Test connection</button><button class="btn btn--ghost" type="button">Remove key</button></div>
      </section>

      <section class="settings-section" id="privacy">
        <div class="settings-section__head"><h2>Privacy</h2><p>Plain words, not a promise the browser cannot keep.</p></div>
        <div class="banner banner--quiet">
          <div class="banner__content"><span class="banner__title">Stored unencrypted in this browser.</span><span class="banner__body">No server, no account, no analytics. Anyone with access to this device or its browser extensions may be able to read your journal. Use a device passcode and a browser profile you trust.</span></div>
        </div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Local-only entries</strong><span>2 entries are kept away from the AI reader. The on-device reader still reads them when you ask.</span></div>
          <div class="setting-row__control"><a class="link link--moss" href="calendar.html">Review the days</a></div>
        </div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Export everything</strong><span>JSON keeps every source and setting. Markdown is a readable diary. The AI key is not included.</span></div>
          <div class="setting-row__control"><div class="cluster"><button class="btn btn--secondary" type="button">Export JSON</button><button class="btn btn--secondary" type="button">Export Markdown</button></div></div>
        </div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Delete everything</strong><span>Removes every Morrow key from this browser. Browser backups may still exist.</span></div>
          <div class="setting-row__control"><button class="btn btn--clay" type="button">Delete everything</button></div>
        </div>
      </section>

      <section class="settings-section" id="plan">
        <div class="settings-section__head"><h2>Plan</h2><p>Trial, grace and demo billing, in plain words.</p></div>
        <div class="banner"><div class="banner__content"><span class="banner__title">Trial · 5 days left.</span><span class="banner__body">No card. After the trial, writing, calendar, Now, history and export stay free. Future horizons and trade previews are the paid part.</span></div></div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Monthly</strong><span>$6.99 a month. Cancel in Settings while this is a demo.</span></div>
          <div class="setting-row__control"><a class="btn btn--secondary" href="plans.html">Choose monthly</a></div>
        </div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Annual</strong><span>$49 a year. Save $34.88 against twelve monthly payments.</span></div>
          <div class="setting-row__control"><a class="btn btn--primary" href="plans.html">Choose annual</a></div>
        </div>
        <p class="mono faint">Demo billing. No card is collected and no payment is taken.</p>
      </section>

      <section class="settings-section" id="appearance">
        <div class="settings-section__head"><h2>Appearance</h2><p>Light for the morning, dark for the night, or follow the device.</p></div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Theme</strong><span>System is the default. The mockup switch at the corner is only for review.</span></div>
          <div class="setting-row__control"><div class="cluster"><button class="btn btn--secondary btn--sm" type="button">Light</button><button class="btn btn--secondary btn--sm" type="button">Dark</button><button class="btn btn--primary btn--sm" type="button">System</button></div></div>
        </div>
        <div class="setting-row">
          <div class="setting-row__copy"><strong>Motion</strong><span>Morrow follows your device's reduced-motion setting. Nothing essential depends on animation.</span></div>
          <div class="setting-row__control"><span class="mono faint">Follows device</span></div>
        </div>
      </section>
    </div>
  </div>
</div>`,
  states: [
    statePiece(
      "AI reader off, the default",
      `<label class="switch"><input type="checkbox"><span class="switch__track"></span><span class="mono">Off</span></label>
      <p style="margin-top:12px">Only the on-device reader runs. Nothing can leave the browser. The AI fields stay hidden until the person chooses to turn it on.</p>
      <button class="btn btn--secondary" type="button">Set up the AI reader</button>`,
    ),
    statePiece(
      "AI connection failed",
      `<div class="banner banner--clay"><div class="banner__content"><span class="banner__title">The connection did not work.</span><span class="banner__body">This endpoint may not allow browser requests (CORS), the key may be invalid, or the request timed out after 20 seconds. Nothing was lost and no journal text was logged.</span></div></div>
      <div class="cluster" style="margin-top:12px"><button class="btn btn--secondary" type="button">Try again</button><button class="btn btn--ghost" type="button">Use on-device only</button></div>`,
      true,
    ),
    statePiece(
      "Delete confirmation",
      `<h3>Type DELETE to remove everything.</h3>
      <p>There is no undo in this browser. Export a JSON copy first if you might want the journal later.</p>
      <input class="input" value="DEL" aria-label="Type DELETE to confirm">
      <div class="cluster" style="margin-top:10px"><button class="btn btn--secondary" type="button">Cancel</button><button class="btn btn--clay" type="button" disabled>Delete everything</button></div>`,
    ),
    statePiece(
      "Export ready",
      `<div class="banner"><div class="banner__content"><span class="banner__title">morrow-export-2026-12-03.json</span><span class="banner__body">Includes entries, confirmed observations, sources, tests, subscription and settings. The AI key is left out.</span></div></div>
      <div class="cluster" style="margin-top:12px"><button class="btn btn--primary" type="button">Download JSON</button><button class="btn btn--secondary" type="button">Download Markdown</button></div>`,
    ),
  ],
});

/* ------------------------------------------------------------------ */
/* Safety                                                              */
/* ------------------------------------------------------------------ */

const safety = standalonePage({
  title: "Safety",
  content: `<div class="safety-page">
  <header class="safety-topbar">
    <a class="brand brand--small" href="today.html"><span class="brand__mark" aria-hidden="true"></span><span class="brand__name">Morrow</span></a>
    <a class="link link--quiet" href="today.html">Close</a>
  </header>
  <main id="main" class="safety-wrap">
    <div class="safety-rule" aria-hidden="true"></div>
    <span class="chip chip--clay">Before anything else</span>
    <h1 class="safety-title" style="margin-top:18px">Let&rsquo;s stop here for a moment.</h1>
    <p class="safety-lede">What you wrote sounds heavy. You do not have to explain anything to Morrow. Here are real places that can help, right now.</p>
    <p class="safety-note">Morrow is not a crisis service. If you are in immediate danger, call your local emergency number. You can still save today's writing without analysis, and the future will wait.</p>

    <div class="country-row">
      <label class="mono faint" for="country">Country</label>
      <select class="select" id="country">
        <option value="us" selected>United States</option>
        <option value="uk">United Kingdom / Ireland</option>
        <option value="au">Australia</option>
        <option value="ca">Canada</option>
        <option value="in">India</option>
        <option value="else">Elsewhere</option>
      </select>
    </div>
    <p class="mono faint country-note">Showing support for <span data-country-note>United States</span>. Change the country if this is not where you are.</p>

    <section class="resource-section" aria-labelledby="crisis-head">
      <div class="resource-section__head"><h2 id="crisis-head">Talk to someone now</h2><span class="mono faint">24/7 &middot; free</span></div>
      <div class="resource-grid">
        <div class="resource" data-country="us"><span class="resource__name">988 Suicide &amp; Crisis Lifeline</span><span class="resource__number">988</span><span class="resource__note">Call or text. United States.</span></div>
        <div class="resource" data-country="us"><span class="resource__name">Crisis Text Line</span><span class="resource__number">Text HOME to 741741</span><span class="resource__note">Text with a trained crisis counselor.</span></div>
        <div class="resource" data-country="uk"><span class="resource__name">Samaritans</span><span class="resource__number">116 123</span><span class="resource__note">United Kingdom and Ireland. Free to call.</span></div>
        <div class="resource" data-country="au"><span class="resource__name">Lifeline</span><span class="resource__number">13 11 14</span><span class="resource__note">Australia. 24/7 crisis support.</span></div>
        <div class="resource" data-country="ca"><span class="resource__name">Suicide Crisis Helpline</span><span class="resource__number">988</span><span class="resource__note">Canada. Call or text.</span></div>
        <div class="resource" data-country="in"><span class="resource__name">Kiran</span><span class="resource__number">1800-599-0019</span><span class="resource__note">India. 24/7 mental-health support.</span></div>
        <div class="resource" data-country="all"><span class="resource__name">Find a helpline</span><span class="resource__number">findahelpline.com</span><span class="resource__note">A directory of verified support lines by country.</span></div>
      </div>
    </section>

    <section class="resource-section" aria-labelledby="dv-head">
      <div class="resource-section__head"><h2 id="dv-head">If someone is hurting you</h2><span class="mono faint">Domestic violence</span></div>
      <div class="resource-grid">
        <div class="resource" data-country="us"><span class="resource__name">National Domestic Violence Hotline</span><span class="resource__number">1-800-799-7233</span><span class="resource__note">United States. Text START to 88788. thehotline.org.</span></div>
        <div class="resource" data-country="uk"><span class="resource__name">National Domestic Abuse Helpline</span><span class="resource__number">0808 2000 247</span><span class="resource__note">United Kingdom. Free, 24/7.</span></div>
        <div class="resource" data-country="au"><span class="resource__name">1800RESPECT</span><span class="resource__number">1800 737 732</span><span class="resource__note">Australia. Sexual assault and domestic violence support.</span></div>
        <div class="resource" data-country="ca"><span class="resource__name">Assaulted Women&rsquo;s Helpline</span><span class="resource__number">1-866-863-0511</span><span class="resource__note">Ontario, Canada. 24/7.</span></div>
        <div class="resource" data-country="in"><span class="resource__name">Women Helpline</span><span class="resource__number">181</span><span class="resource__note">India. 24/7 support for women in distress.</span></div>
        <div class="resource" data-country="else"><span class="resource__name">Find a helpline</span><span class="resource__number">findahelpline.com</span><span class="resource__note">A directory of verified support lines by country.</span></div>
      </div>
    </section>

    <section class="resource-section" aria-labelledby="emergency-head">
      <div class="resource-section__head"><h2 id="emergency-head">Immediate danger</h2><span class="mono faint">Emergency services</span></div>
      <div class="resource-grid">
        <div class="resource" data-country="us"><span class="resource__name">United States</span><span class="resource__number">911</span><span class="resource__note">If you or someone else is in immediate danger.</span></div>
        <div class="resource" data-country="uk"><span class="resource__name">United Kingdom &amp; Ireland</span><span class="resource__number">999 or 112</span><span class="resource__note">Emergency services.</span></div>
        <div class="resource" data-country="au"><span class="resource__name">Australia</span><span class="resource__number">000</span><span class="resource__note">Emergency services.</span></div>
        <div class="resource" data-country="ca"><span class="resource__name">Canada</span><span class="resource__number">911</span><span class="resource__note">Emergency services.</span></div>
        <div class="resource" data-country="in"><span class="resource__name">India</span><span class="resource__number">112</span><span class="resource__note">Emergency services.</span></div>
        <div class="resource" data-country="else"><span class="resource__name">Local emergency services</span><span class="resource__number">Your local emergency number</span><span class="resource__note">If you or someone else is in immediate danger.</span></div>
      </div>
    </section>

    <div class="safety-actions">
      <a class="btn btn--primary" href="today.html">Save today's writing without analysis</a>
      <a class="btn btn--secondary" href="today.html">I&rsquo;m safe right now &middot; resume the future</a>
      <a class="btn btn--ghost" href="today.html">Return to writing</a>
    </div>
    <p class="mono faint" style="margin-top:18px">The future is paused. Crisis text is not used in any number. This pause and any resume are dated.</p>
  </main>
  <div class="safety-dock">
    <a class="btn btn--primary" href="today.html">Save without analysis</a>
    <a class="btn btn--secondary" href="today.html">I&rsquo;m safe &middot; resume</a>
  </div>
  <script>
    (() => {
      const select = document.getElementById("country");
      if (!select) return;
      const cards = Array.from(document.querySelectorAll(".resource[data-country]"));
      const note = document.querySelector("[data-country-note]");
      const apply = () => {
        const value = select.value;
        cards.forEach((card) => {
          const countries = card.dataset.country.split(" ");
          card.hidden = !(countries.includes(value) || countries.includes("all") || (value === "else" && countries.includes("else")));
        });
        if (note) note.textContent = select.options[select.selectedIndex].text;
      };
      select.addEventListener("change", apply);
      apply();
    })();
  </script>
</div>`,
  states: [
    statePiece(
      "Ambiguous distress",
      `<div class="banner banner--clay"><div class="banner__content"><span class="banner__title">This sounds heavy.</span><span class="banner__body">The future is not paused automatically. You can read the day, or save it without analysis. Real support is here either way.</span></div></div>
      <div class="cluster" style="margin-top:12px"><button class="btn btn--primary" type="button">Read my day</button><button class="btn btn--secondary" type="button">Save without analysis</button><a class="link link--moss" href="safety.html">See support</a></div>`,
      true,
    ),
    statePiece(
      "Resume the future",
      `<h3>Resume only when you mean it.</h3>
      <p>This records today as the resume date and turns the future back on. It does not change the entry or remove the support screen.</p>
      <button class="btn btn--primary" type="button">I'm safe right now</button>
      <button class="btn btn--ghost" type="button">Not yet</button>`,
    ),
    statePiece(
      "Another country",
      `<h3>Elsewhere.</h3>
      <p>Morrow does not guess your location. Choose a country in Settings, or use <a class="link link--moss" href="https://findahelpline.com">findahelpline.com</a> to find a verified line. For immediate danger, call your local emergency number.</p>
      <a class="btn btn--secondary" href="settings.html#you">Choose a country</a>`,
    ),
    statePiece(
      "Saved without analysis",
      `<div class="banner"><div class="banner__content"><span class="banner__title">The day is saved.</span><span class="banner__body">No habits were read. The future stays paused until you choose to resume it. You can close this and go back to writing.</span></div></div>
      <a class="btn btn--secondary" href="today.html">Return to today</a>`,
      true,
    ),
  ],
});

/* ------------------------------------------------------------------ */
/* Plans                                                               */
/* ------------------------------------------------------------------ */

const plans = standalonePage({
  title: "Plans",
  content: `<div class="safety-topbar">
    <a class="brand brand--small" href="today.html"><span class="brand__mark" aria-hidden="true"></span><span class="brand__name">Morrow</span></a>
    <a class="link link--quiet" href="today.html">Back to today</a>
  </div>
  <main id="main" class="plans-page">
    <div class="plans-head">
      <div class="plans-head__meta">
        <span class="eyebrow">Plans</span>
        <span class="chip chip--sun">Trial &middot; 5 days left</span>
      </div>
      <h1 style="margin-top:14px">The journal stays yours.</h1>
      <p>Writing, your calendar, Now, history and export stay free. The future horizons, trade previews and seven-day tests are the paid part. No card was needed to start, and no card is needed to keep writing.</p>
    </div>

    <div class="plan-grid">
      <section class="plan" aria-labelledby="monthly-plan">
        <div class="plan__name" id="monthly-plan"><span>Monthly</span><span class="mono faint">Flexible</span></div>
        <div class="plan__price">$6.99 <small>/ month</small></div>
        <p class="plan__terms">Billed monthly in the real product. This build uses a demo checkout; no payment is taken.</p>
        <ul class="plan__features">
          <li>All six future horizons</li>
          <li>One-habit trade previews</li>
          <li>Seven-day tests</li>
          <li>Everything in the free journal</li>
        </ul>
        <button class="btn btn--secondary" type="button">Choose monthly</button>
      </section>

      <section class="plan plan--annual" aria-labelledby="annual-plan">
        <div class="plan__name" id="annual-plan"><span>Annual</span><span class="chip chip--moss">Save $34.88</span></div>
        <div class="plan__price">$49 <small>/ year</small></div>
        <p class="plan__terms">One payment for a year. In the real product this renews yearly until cancelled. This build is a demo.</p>
        <ul class="plan__features">
          <li>All six future horizons</li>
          <li>One-habit trade previews</li>
          <li>Seven-day tests</li>
          <li>Everything in the free journal</li>
        </ul>
        <button class="btn btn--primary" type="button">Choose annual</button>
      </section>
    </div>

    <div class="demo-note"><span class="status-dot" style="color:var(--sun);margin-top:5px"></span><span><strong>Demo checkout.</strong> This build does not take a card, charge money, or contact a payment provider. Choosing a plan turns on a demo subscription so the access rules can be tried. The real product will use a payment provider with test mode before launch.</span></div>

    <div class="plans-foot">
      <p>5 days left in the trial. No card. After it ends, your history stays readable and exportable.</p>
      <a class="link link--quiet" href="today.html">Keep writing for free</a>
    </div>
  </main>`,
  states: [
    statePiece(
      "Trial active",
      `<div class="banner"><div class="banner__content"><span class="banner__title">5 days left in the trial.</span><span class="banner__body">No card. Every future horizon and trade preview is open. The trial started when you finished the start sheet.</span></div></div>`,
      true,
    ),
    statePiece(
      "First-future grace",
      `<div class="banner banner--quiet"><div class="banner__content"><span class="banner__title">The trial ended before the evidence arrived.</span><span class="banner__body">Your first future stays open until you confirm one, or 30 days after sign-up. Confirming it starts a one-time 7-day first-future week.</span></div></div>`,
      true,
    ),
    statePiece(
      "Demo subscription active",
      `<h3>Annual demo plan.</h3>
      <p>Full access is on. No money was taken. You can cancel the demo in Settings and the future will lock at the next check, while the journal and export stay free.</p>
      <div class="cluster" style="margin-top:12px"><span class="chip chip--moss">Active</span><button class="btn btn--secondary" type="button">Cancel demo</button></div>`,
    ),
    statePiece(
      "Demo checkout confirmation",
      `<h3>Activate the annual demo?</h3>
      <p>No card. No payment. This only switches the access rule so the full future is visible in this browser.</p>
      <div class="cluster" style="margin-top:12px"><button class="btn btn--primary" type="button">Activate demo plan</button><button class="btn btn--ghost" type="button">Not now</button></div>`,
    ),
  ],
});

/* ------------------------------------------------------------------ */
/* Index                                                               */
/* ------------------------------------------------------------------ */

const index = `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>Morrow · Design mockups</title>
  <script>try{var t=localStorage.getItem("morrow-mockup-theme");if(t)document.documentElement.dataset.theme=t;else if(matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.dataset.theme="dark";}catch(e){}</script>
  <link rel="stylesheet" href="design.css">
  <link rel="stylesheet" href="mockup.css">
</head>
<body>
  <main class="index-page" id="main">
    <header class="index-head">
      <span class="eyebrow">Design mockups &middot; 3 December 2026</span>
      <h1>Morrow, before it is built.</h1>
      <p>The quiet almanac direction: cool paper, deep ink-green, a thin horizon line, and one real photograph. Spectral for the writing, Archivo for the interface, IBM Plex Mono for dates and numbers. Every screen below is a real static mockup using the shared design system. Open one, use the theme switch in the corner, and look at the states under each screen.</p>
      <div class="index-meta"><span>8 screens</span><span>Light + dark</span><span>390 / 768 / 1440</span><span>No UI kit</span></div>
    </header>

    <div class="index-grid">
      <a class="index-card" href="screens/welcome.html"><span class="index-card__num">01</span><span class="index-card__name">Welcome</span><span class="index-card__desc">The promise, the photograph, the start sheet. The primary action is one decision: begin, or look at a sample future.</span><span class="index-card__states">States: start sheet, sample mode, privacy disclosure</span></a>
      <a class="index-card" href="screens/today.html"><span class="index-card__num">02</span><span class="index-card__name">Today</span><span class="index-card__desc">The writing surface leads. A 21-day strip and trial status sit quietly beside it. The local-only switch is at the point of writing.</span><span class="index-card__states">States: existing entry, future paused, storage full, draft restored</span></a>
      <a class="index-card" href="screens/reading.html"><span class="index-card__num">03</span><span class="index-card__name">Check what I found</span><span class="index-card__desc">The entry with exact phrases highlighted, two questions at most, and every proposal decided before saving.</span><span class="index-card__states">States: no habits, AI unavailable, local only, long entry</span></a>
      <a class="index-card" href="screens/time.html"><span class="index-card__num">04</span><span class="index-card__name">Time</span><span class="index-card__desc">The signature horizon. Now is evidence with sources; Future is arithmetic with ranges and a one-habit trade preview. This mockup shows 1 year and the age-60 cap.</span><span class="index-card__states">States: not enough evidence, Now, age 60 reached, no birth year, trial ended</span></a>
      <a class="index-card" href="screens/calendar.html"><span class="index-card__num">05</span><span class="index-card__name">Calendar</span><span class="index-card__desc">Written days, gaps and safety-saved days. A gap reads as silence, not failure. No streaks and no red marks.</span><span class="index-card__states">States: written day, safety-saved day, no entries, long entry</span></a>
      <a class="index-card" href="screens/settings.html"><span class="index-card__num">06</span><span class="index-card__name">Settings</span><span class="index-card__desc">The AI reader with the key masked, unencrypted-storage copy, export, delete, plan and theme. The key never appears in an export.</span><span class="index-card__states">States: AI off, AI failure, delete confirmation, export ready</span></a>
      <a class="index-card" href="screens/safety.html"><span class="index-card__num">07</span><span class="index-card__name">Safety</span><span class="index-card__desc">The calmest screen: no alarm colour, real numbers, a way to save the day without analysis, and an explicit resume.</span><span class="index-card__states">States: ambiguous distress, resume, another country, saved without analysis</span></a>
      <a class="index-card" href="screens/plans.html"><span class="index-card__num">08</span><span class="index-card__name">Plans</span><span class="index-card__desc">A paywall without a trap: the free journal is named first, the prices are arithmetic, and the demo checkout says exactly what it is.</span><span class="index-card__states">States: trial active, first-future grace, demo active, checkout</span></a>
    </div>

    <div class="index-values">
      <div class="index-value"><strong>Spectral</strong><span>Display, journal, numbers</span></div>
      <div class="index-value"><strong>Archivo</strong><span>Interface and body</span></div>
      <div class="index-value"><strong>IBM Plex Mono</strong><span>Dates, units, sources</span></div>
      <div class="index-value"><strong>#2C493A</strong><span>Deep ink-green, the one accent</span></div>
    </div>
  </main>
  <div class="mockup-bar" role="group" aria-label="Mockup controls">
    <a class="mockup-bar__link" href="screens/welcome.html">Open welcome</a>
    <button class="mockup-bar__button" type="button" data-theme-toggle>Dark</button>
  </div>
  <script src="mockup.js"></script>
</body>
</html>`;

writeFileSync(join(here, "index.html"), index);
writeFileSync(join(screensDir, "welcome.html"), welcome);
writeFileSync(join(screensDir, "today.html"), today);
writeFileSync(join(screensDir, "reading.html"), reading);
writeFileSync(join(screensDir, "time.html"), time);
writeFileSync(join(screensDir, "calendar.html"), calendar);
writeFileSync(join(screensDir, "settings.html"), settings);
writeFileSync(join(screensDir, "safety.html"), safety);
writeFileSync(join(screensDir, "plans.html"), plans);

for (const file of ["design.css", "mockup.css", "mockup.js", "fonts.css"]) {
  copyFileSync(join(here, file), join(screensDir, file));
}
copyFileSync(join(here, "..", "..", "public", "images", "morrow-horizon.jpg"), join(screensDir, "morrow-horizon.jpg"));
if (existsSync(join(here, "fonts"))) {
  cpSync(join(here, "fonts"), join(screensDir, "fonts"), { recursive: true });
}
console.log("Wrote 8 screens and the design index.");
