import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const ENTRY =
  "Walked for 30 minutes before the light came up. Read for 20 minutes in bed. Didn't drink. Up at six, before the alarm.";

const AI_READING = {
  habits: [
    {
      key: "morning_walk",
      label: "Morning walk",
      polarity: "good",
      quote: "Walked for 30 minutes before the light came up.",
      domains: ["health", "energy"],
      unit: "morning walks",
      note: "A walk before sunrise.",
    },
    {
      key: "reading",
      label: "Reading",
      polarity: "good",
      quote: "Read for 20 minutes in bed.",
      domains: ["mind"],
      unit: "reading sessions",
      note: "Reading in bed.",
    },
    {
      key: "no_alcohol",
      label: "No alcohol",
      polarity: "good",
      quote: "Didn't drink.",
      domains: ["health"],
      unit: "alcohol-free days",
      note: "A day without alcohol.",
    },
  ],
};

const FOCUS_READING = {
  habits: [
    {
      key: "scrolling",
      label: "Scrolling",
      polarity: "bad",
      quote: "I scrolled until midnight.",
      domains: ["mind", "energy"],
      unit: "scroll sessions",
      note: "Phone in bed.",
    },
    {
      key: "walking",
      label: "Walking",
      polarity: "good",
      quote: "I walked at lunch.",
      domains: ["health"],
      unit: "walks",
      note: "A walk at lunch.",
    },
  ],
};

async function mockAi(page: import("@playwright/test").Page) {
  await page.route("**/api/ai/chat/completions", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ choices: [{ message: { content: JSON.stringify(AI_READING) } }] }),
    });
  });
}

async function goto(page: import("@playwright/test").Page, path: string) {
  await page.goto(path);
  await page.waitForSelector('body[data-morrow-ready="true"]', { timeout: 8000 });
  // A background tab can throttle the preloader's rAF and timer, leaving its
  // cover over the page. The cover is visual only, so hide it in the suite.
  await page.addStyleTag({ content: ".preloader{display:none!important}" });
}

async function startJournal(page: import("@playwright/test").Page) {
  await goto(page, "/#/welcome");
  await page.locator(".preloader").waitFor({ state: "detached", timeout: 8000 }).catch(() => {});
  await page.locator("header").getByRole("button", { name: /begin a journal/i }).click();
  await page.getByLabel(/name, if you want one/i).fill("Mara");
  await page.getByLabel(/birth year, optional/i).fill("1972");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /start my 7 days/i }).click();
  await expect(page).toHaveURL(/#\/today$/);
}

async function dismissGuide(page: import("@playwright/test").Page) {
  const guide = page.getByRole("dialog", { name: /this journal is yours/i });
  await guide.waitFor({ state: "visible", timeout: 3000 }).catch(() => {});
  if (await guide.isVisible().catch(() => false)) {
    await guide.getByRole("button", { name: "Skip", exact: true }).click();
    await expect(guide).toHaveCount(0);
  }
}

async function beginJournal(page: import("@playwright/test").Page) {
  await startJournal(page);
  await dismissGuide(page);
}

test("a new journal stays empty after exploring the sample", async ({ page }) => {
  await goto(page, "/#/sample/patterns");
  await expect(page.locator(".domain-node")).toHaveCount(7);
  await beginJournal(page);
  await expect(page.getByLabel(/today's entry/i)).toHaveValue("");
  await page.evaluate(() => { location.hash = "/sample/today"; });
  await expect(page.locator(".habit-row").first()).toBeVisible();
  await page.evaluate(() => { location.hash = "/today"; });
  await expect(page.getByLabel(/today's entry/i)).toHaveValue("");
  await expect(page.locator(".habit-row")).toHaveCount(0);
  await goto(page, "/#/patterns");
  await expect(page.getByRole("heading", { name: "No entries yet." })).toBeVisible();
  await expect(page.locator(".domain-node, .domain-detail, .scenario-card")).toHaveCount(0);
  await page.getByRole("link", { name: "Write my first entry" }).click();
  await expect(page.getByLabel(/today's entry/i)).toHaveValue("");
  const counts = await page.evaluate(() => {
    const journal = JSON.parse(localStorage.getItem("morrow.v1")!);
    return [journal.entries.length, journal.observations.length];
  });
  expect(counts).toEqual([0, 0]);
});

test.describe("local midnight", () => {
  test.use({ timezoneId: "Asia/Beirut" });
  test("locks an unfinished page and opens a blank day", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-12T21:58:00Z") });
    await beginJournal(page);
    await expect(page.locator(".today-head time")).toHaveAttribute("datetime", "2026-12-12");
    await page.getByLabel(/today's entry/i).fill("My last words before midnight.");
    await page.clock.fastForward(121000);
    await expect(page.locator(".today-head time")).toHaveAttribute("datetime", "2026-12-13");
    await expect(page.getByLabel(/today's entry/i)).toHaveValue("");
    await goto(page, "/#/today/2026-12-12");
    await expect(page.locator(".closed-day")).toContainText("My last words before midnight.");
    await expect(page.locator(".closed-day")).toContainText("Closed at midnight");
    await expect(page.locator("main textarea")).toHaveCount(0);
  });
});

test("the walkthrough explains the loop and can be replayed", async ({ page }) => {
  await startJournal(page);
  const guide = page.locator(".guide");
  await expect(guide).toBeVisible();
  await expect(page.getByRole("dialog", { name: /this journal is yours/i })).toBeVisible();
  await expect(guide).toContainText(/keeps the writing in this browser/i);
  await expect(guide).toContainText(/1 \/ 9/);
  const guideAxe = await new AxeBuilder({ page }).include(".guide").analyze();
  expect(guideAxe.violations.filter((item) => item.impact === "serious" || item.impact === "critical")).toEqual([]);

  for (let step = 0; step < 5; step += 1) {
    await guide.getByRole("button", { name: "Next", exact: true }).click();
  }
  await expect(page).toHaveURL(/#\/patterns$/);
  await expect(guide).toContainText(/explore your patterns/i);
  await expect(guide).toContainText(/6 \/ 9/);
  expect(await page.locator(".app-shell").getAttribute("inert")).not.toBeNull();

  await guide.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page).toHaveURL(/#\/today$/);
  await expect(guide).toContainText(/you stay in control/i);
  await guide.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page).toHaveURL(/#\/patterns$/);
  await guide.getByRole("button", { name: "Next", exact: true }).click();
  await expect(guide).toContainText(/look back at your words/i);

  await guide.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(guide).toHaveCount(0);
  expect(await page.locator(".app-shell").getAttribute("inert")).toBeNull();

  await page.getByRole("button", { name: /more/i }).click();
  await page.getByRole("button", { name: "Walkthrough", exact: true }).click();
  await expect(guide).toBeVisible();
  await expect(page).toHaveURL(/#\/today$/);
  await guide.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(guide).toHaveCount(0);
});

test("the walkthrough fits a phone", async ({ page }) => {
  await startJournal(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const guide = page.locator(".guide");
  await expect(guide).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  const next = await guide.getByRole("button", { name: "Next", exact: true }).boundingBox();
  expect(next?.height ?? 0).toBeGreaterThanOrEqual(44);
  const card = await guide.locator(".guide__card").boundingBox();
  expect(card?.width ?? 0).toBeLessThanOrEqual(390);

  await guide.getByRole("button", { name: "Skip", exact: true }).click();
});

test("the daily loop: write, read, save, patterns, history, calendar, export, support", async ({ page }) => {
  await mockAi(page);
  await beginJournal(page);
  await goto(page, "/");
  await expect(page).toHaveURL(/#\/today$/);
  await expect(page.locator(".today-head .eyebrow")).toContainText(/Day 1$/);
  await expect(page.getByRole("button", { name: /read the day/i })).toBeVisible();

  await page.getByLabel(/today's entry/i).fill(ENTRY);
  await page.getByRole("button", { name: /read the day/i }).click();

  await expect(page.getByRole("heading", { name: /what Morrow noticed/i })).toBeVisible();
  await expect(page.locator(".habit-row")).toHaveCount(3);
  await expect(page.locator(".habit-lane--good .habit-row__name strong").first()).toHaveText(/morning walk/i);
  await expect(page.locator(".habit-lane--good .habit-row__quote").first()).toContainText(
    "Walked for 30 minutes before the light came up.",
  );
  const readingAxe = await new AxeBuilder({ page }).analyze();
  expect(
    readingAxe.violations.filter((v) => v.impact === "serious" || v.impact === "critical"),
  ).toEqual([]);

  await page.getByRole("button", { name: "Not this: Morning walk", exact: true }).click();
  await expect(page.locator(".habit-row.is-dropped")).toHaveCount(1);
  await page.getByRole("button", { name: "Undo Morning walk", exact: true }).click();
  await expect(page.locator(".habit-row.is-dropped")).toHaveCount(0);

  await expect(page.getByText(/submitting locks your words/i)).toBeVisible();
  await expect(page.locator(".bracket")).toContainText("Morning walk");
  await expect(page.locator(".bracket__caption")).toContainText(/3 good and no bad/i);
  const otherTab = await page.context().newPage();
  await goto(otherTab, "/#/today");
  await expect(otherTab.getByLabel(/today's entry/i)).toBeVisible();
  await page.getByRole("button", { name: /submit and lock/i }).click();
  await expect(otherTab.locator(".closed-day")).toContainText(ENTRY);
  await expect(otherTab.locator("textarea")).toHaveCount(0);
  await otherTab.close();
  await expect(page.locator(".closed-day")).toContainText(ENTRY);
  await page.reload();
  await expect(page.locator(".closed-day")).toContainText(ENTRY);
  await expect(page.locator("main textarea, main input, main select, .sent-page__edit")).toHaveCount(0);

  await goto(page, "/#/patterns");
  await expect(page.getByRole("heading", { name: "Patterns in your days.", exact: true })).toBeVisible();
  await expect(page.locator(".domain-node")).toHaveCount(7);
  await page.getByRole("button", { name: /^Health:/ }).click();
  await expect(page.locator(".domain-detail")).toContainText("Health");
  await expect(page.locator(".domain-detail")).toContainText(/at least three saved reading days/i);
  await expect(page.locator(".domain-detail")).not.toContainText(/months? ahead/i);

  await goto(page, "/#/history");
  await expect(page.getByRole("heading", { name: "History.", exact: true })).toBeVisible();
  await expect(page.getByText(/the last 21 days/i).first()).toBeVisible();
  await expect(page.getByText(/1 written day/i).first()).toBeVisible();
  await page.locator(".thread__summary").filter({ hasText: "Morning walk" }).click();
  await expect(page.locator(".thread").filter({ hasText: "Morning walk" })).toContainText(
    "Walked for 30 minutes before the light came up.",
  );

  await goto(page, "/#/calendar");
  await expect(page.getByText(/choose any past or present day/i)).toBeVisible();
  await expect(page.getByText(/a day with sources/i)).toBeVisible();
  await page.getByRole("link", { name: /open the full day/i }).click();
  await expect(page).toHaveURL(/#\/today\/\d{4}-\d{2}-\d{2}$/);
  await expect(page.getByText(ENTRY)).toBeVisible();
  await expect(page.getByText(/submitted at/i)).toBeVisible();

  const realJournal = await page.evaluate(() => localStorage.getItem("morrow.v1"));
  await goto(page, "/#/sample/patterns");
  await expect(page.getByText(/sample days\. this is not your journal/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Patterns in your days.", exact: true })).toBeVisible();
  await expect(page.locator(".domain-node")).toHaveCount(7);
  await expect(page.locator(".domain-detail")).toContainText(/reading days with any habit in this area/i);
  await expect(page.locator(".scenario-card").first()).toBeVisible();
  await expect(page.locator(".scenario-block")).toContainText(/from saved readings/i);
  await expect(page.locator(".scenario-card__possibility").first()).toHaveText(/^“.+”$/s);
  await page.getByRole("button", { name: /^Mind:/ }).click();
  const scrollingCard = page.locator(".scenario-card").filter({ hasText: "Scrolling" });
  await scrollingCard.getByRole("button", { name: "Let it go: Scrolling", exact: true }).click();
  await expect(page.locator(".focus-note")).toHaveCount(0);
  await scrollingCard.getByRole("button", { name: "Try this: Scrolling", exact: true }).click();
  await expect(page.locator(".focus-note__title")).toContainText("Put the phone aside and read a page of a book");
  await page.locator(".focus-note").getByRole("button", { name: "Let it go: Scrolling", exact: true }).click();
  await expect(page.locator(".focus-note")).toHaveCount(0);
  await page.locator(".what-if > summary").click();
  await expect(page.getByRole("heading", { name: "Compare your target.", exact: true })).toBeVisible();
  await expect(page.locator(".fork-field")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/\bfutures?\b|forecast|prediction|days a year|months? ahead/i);
  await expect(page.locator(".fork-caveat")).toContainText(/how the rates compare/i);
  await page.getByRole("link", { name: "Today", exact: true }).click();
  await expect(page).toHaveURL(/#\/sample\/today$/);
  const afterSample = await page.evaluate(() => localStorage.getItem("morrow.v1"));
  expect(afterSample).toBe(realJournal);

  await goto(page, "/#/settings");
  await page.getByLabel("Name").fill("Mara");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /export json/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^morrow-export-\d{4}-\d{2}-\d{2}\.json$/);
  const path = await download.path();
  expect(path).toBeTruthy();
  const exported = await readFile(path!, "utf8");
  expect(exported).toContain("Walked for 30 minutes");
  expect(exported).not.toContain("sk-");

  await page.getByLabel(/type delete to confirm/i).fill("delete");
  await expect(page.getByRole("button", { name: /^Delete everything$/ })).toBeDisabled();
  await page.getByLabel(/type delete to confirm/i).fill("");

  await goto(page, "/#/safety?mode=high");
  await expect(page.getByRole("heading", { name: /let's stop here for a moment/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "988" })).toBeVisible();
  await expect(page.getByRole("link", { name: /findahelpline\.com/i }).first()).toBeVisible();
  await expect(page.getByText(/morrow is not a crisis service/i)).toBeVisible();
});

test("the on-device fallback carries the loop when the AI route fails", async ({ page }) => {
  await page.route("**/api/ai/chat/completions", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "The AI reader is not connected on this server." }),
    }),
  );
  await beginJournal(page);
  await page.getByLabel(/today's entry/i).fill(ENTRY);
  await page.getByRole("button", { name: /read the day/i }).click();

  await expect(page.getByRole("heading", { name: /what Morrow noticed/i })).toBeVisible();
  await expect(page.locator(".habit-row")).toHaveCount(3);
  await expect(page.getByText(/on-device fallback read this page/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /try the ai reader again/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /submit and lock/i })).toBeVisible();
});

test("a smoking break gets a selectable replacement", async ({ page }) => {
  await page.route("**/api/ai/chat/completions", route => route.fulfill({ status: 503, json: {} }));
  await beginJournal(page);
  await page.getByLabel(/today's entry/i).fill("I smoked a cigarette after lunch.");
  await page.getByRole("button", { name: /read the day/i }).click();
  await expect(page.locator(".habit-row__idea-text")).toHaveCount(3);
  await expect(page.locator(".habit-row__idea-text").first()).toContainText("fruit after your meal");
  await page.getByRole("radio", { name: /favorite song/i }).check();
  await page.getByText("Compare both routines", { exact: true }).click();
  const preview = page.getByRole("region", { name: "Compare two routines" });
  await expect(preview).toContainText("Listen to a favorite song");
  await preview.getByRole("slider").press("End");
  await expect(preview).toContainText("28 chances");
  await page.getByRole("button", { name: "Try for 7 days: Smoking", exact: true }).click();
  await page.getByRole("button", { name: "Let it go: Smoking" }).first().click();
  await page.getByRole("radio", { name: "Write my own" }).check();
  const save = page.getByRole("button", { name: "Try for 7 days: Smoking" });
  await expect(save).toBeDisabled();
  await page.getByLabel("My replacement for Smoking").fill("Play guitar");
  await save.click();
  await expect(page.locator(".focus-note__title")).toContainText("Play guitar");
  await page.getByRole("button", { name: /submit and lock/i }).click();
  await goto(page, "/#/patterns");
  await expect(page.locator(".focus-note__title")).toContainText("Play guitar");
});

test("one experiment becomes a note, survives a reload and can be let go", async ({ page }) => {
  await page.route("**/api/ai/chat/completions", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ choices: [{ message: { content: JSON.stringify(FOCUS_READING) } }] }),
    }),
  );
  await beginJournal(page);
  await page.getByLabel(/today's entry/i).fill("I scrolled until midnight. I walked at lunch.");
  await page.getByRole("button", { name: /read the day/i }).click();

  const work = page.getByRole("button", { name: "Try for 7 days: Scrolling", exact: true });
  await expect(work).toBeVisible();
  await work.click();

  const note = page.locator(".focus-note");
  await expect(note).toBeVisible();
  await expect(note.locator(".focus-note__title")).toContainText("Put the phone aside and read a page of a book");
  await expect(note.locator(".focus-note__from")).toContainText(/same time|for that time|not advice/i);
  await expect(note.locator(".focus-note__evidence")).toContainText(/no reading day since you chose this/i);
  await expect(note.locator(".focus-note__pending")).toContainText(/not saved yet/i);
  await expect(page.locator(".habit-lane--bad .habit-row")).toContainText("Your chosen experiment");
  const rowRelease = page
    .locator(".habit-lane--bad")
    .getByRole("button", { name: "Let it go: Scrolling", exact: true });
  await expect(rowRelease).toBeVisible();
  await expect(rowRelease).toBeFocused();
  await expect(page.getByRole("status").first()).toContainText(/Scrolling is now your experiment/i);

  await page.getByRole("button", { name: /submit and lock/i }).click();
  await expect(page.locator(".closed-day")).toBeVisible();
  await page.reload();
  await expect(page.locator(".closed-day")).toBeVisible();

  await goto(page, "/#/patterns");
  await expect(page.locator(".focus-note__evidence")).toContainText(/named Scrolling on the only reading day/i);
  await page.locator(".focus-note").getByRole("button", { name: "Let it go: Scrolling", exact: true }).click();
  await expect(page.locator(".focus-note")).toHaveCount(0);
  const stored = await page.evaluate(
    () => (JSON.parse(localStorage.getItem("morrow.v1")!) as { focus: unknown }).focus,
  );
  expect(stored).toBeNull();

  await goto(page, "/#/today");
  await expect(page.locator(".focus-note")).toHaveCount(0);
  await expect(page.locator(".closed-day")).toBeVisible();
  await expect(page.getByRole("button", { name: "Try for 7 days: Scrolling", exact: true })).toHaveCount(0);
});

test("the experiment note fits a phone", async ({ page }) => {
  await page.route("**/api/ai/chat/completions", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ choices: [{ message: { content: JSON.stringify(FOCUS_READING) } }] }),
    }),
  );
  await beginJournal(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel(/today's entry/i).fill("I scrolled until midnight. I walked at lunch.");
  await page.getByRole("button", { name: /read the day/i }).click();
  await page.getByRole("button", { name: "Try for 7 days: Scrolling", exact: true }).click();

  await expect(page.locator(".focus-note")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  const releaseBox = await page
    .locator(".focus-note")
    .getByRole("button", { name: "Let it go: Scrolling", exact: true })
    .boundingBox();
  expect(releaseBox?.height ?? 0).toBeGreaterThanOrEqual(44);
});

test("a phone is not an afterthought", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await goto(page, "/#/welcome");
  await expect(page.getByRole("heading", { name: /see your habits/i })).toBeVisible();
  await page.getByRole("button", { name: /try a habit swap/i }).click();
  const example = page.getByRole("region", { name: "Compare two routines" });
  await expect(example).toContainText("Eat a piece of fruit");
  await page.getByRole("button", { name: "Scrolling", exact: true }).click();
  await expect(example).toContainText("Read a few pages");
  await example.getByRole("slider").press("Home");
  await expect(example).toContainText("4 chances");
  await expect(example).toContainText("24 days with the old one");
  const welcomeOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(welcomeOverflow).toBeLessThanOrEqual(1);

  await goto(page, "/#/sample/patterns");
  await expect(page.getByRole("heading", { name: "Patterns in your days.", exact: true })).toBeVisible();
  await expect(page.locator(".domain-field")).toBeVisible();
  const patternsOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(patternsOverflow).toBeLessThanOrEqual(1);

  await goto(page, "/#/sample/history");
  await expect(page.getByRole("heading", { name: "History.", exact: true })).toBeVisible();
  const ledgerOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(ledgerOverflow).toBeLessThanOrEqual(1);

  await goto(page, "/#/calendar");
  const calendarOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(calendarOverflow).toBeLessThanOrEqual(1);
});

test("a voice note becomes words the writer can fix", async ({ page }) => {
  await mockAi(page);
  await page.route("**/api/transcribe", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ text: " Walked for 30 minutes before the light came up. [BLANK_AUDIO] " }),
    }),
  );
  await beginJournal(page);

  await page.getByRole("button", { name: /record a voice note/i }).click();
  await expect(page.getByRole("heading", { name: /speak the day/i })).toBeVisible();
  await page.getByRole("button", { name: /start recording/i }).click();
  await expect(page.locator(".voice__live-row [role='status']")).toContainText(/recording/i);

  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: /stop and transcribe/i }).click();

  const draft = page.getByLabel(/your words, before they land/i);
  await expect(draft).toHaveValue("Walked for 30 minutes before the light came up.");
  await draft.fill("Walked for 30 minutes before the light came up. Read for 20 minutes.");
  await page.getByRole("button", { name: /add to the page/i }).click();

  await expect(page.getByLabel(/today's entry/i)).toHaveValue(
    "Walked for 30 minutes before the light came up. Read for 20 minutes.",
  );
  await expect(page.getByLabel(/today's entry/i)).toBeFocused();
  await expect(page.locator(".voice")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /record a voice note/i })).toBeEnabled();
  await expect(page.getByText(/AI reader on · voice notes on/i)).toBeVisible();
});

test("the voice note fits a phone", async ({ page }) => {
  await page.route("**/api/transcribe", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ text: "A short spoken line." }),
    }),
  );
  await beginJournal(page);
  await page.setViewportSize({ width: 390, height: 844 });

  await page.getByRole("button", { name: /record a voice note/i }).click();
  await expect(page.locator(".voice")).toBeVisible();
  const idleOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(idleOverflow).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: /start recording/i }).click();
  await expect(page.locator(".voice__wave")).toBeVisible();
  const liveOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(liveOverflow).toBeLessThanOrEqual(1);

  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: /stop and transcribe/i }).click();
  await expect(page.getByLabel(/your words, before they land/i)).toHaveValue("A short spoken line.");
  const reviewOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(reviewOverflow).toBeLessThanOrEqual(1);

  const voiceAxe = await new AxeBuilder({ page }).analyze();
  expect(
    voiceAxe.violations.filter((v) => v.impact === "serious" || v.impact === "critical"),
  ).toEqual([]);
});

test("a second tab cannot overwrite this one without a choice", async ({ page, context }) => {
  await beginJournal(page);
  const other = await context.newPage();
  await other.goto("/#/today");
  await other.waitForSelector('body[data-morrow-ready="true"]', { timeout: 8000 });

  await page.getByLabel(/today's entry/i).fill("The first tab wrote this.");
  await page.waitForTimeout(1300);
  await expect(other.getByText(/another tab changed this journal/i)).toBeVisible();

  await other.getByLabel(/today's entry/i).fill("The second tab wrote this.");
  await other.waitForTimeout(1300);
  const held = await other.evaluate(
    () => (JSON.parse(localStorage.getItem("morrow.v1")!) as { entries: { text: string }[] }).entries.at(-1)?.text,
  );
  expect(held).toBe("The first tab wrote this.");

  await other.getByRole("button", { name: /keep this copy for now/i }).click();
  await other.waitForTimeout(400);
  const kept = await other.evaluate(
    () => (JSON.parse(localStorage.getItem("morrow.v1")!) as { entries: { text: string }[] }).entries.at(-1)?.text,
  );
  expect(kept).toBe("The second tab wrote this.");
});

test("the paid surfaces are clearly a demo", async ({ page }) => {
  await goto(page, "/#/plans");
  await expect(page.getByRole("heading", { name: /the journal stays yours/i })).toBeVisible();
  await expect(page.getByText(/\$6\.99/)).toBeVisible();
  await expect(page.getByText(/\$49\.00/)).toBeVisible();
  await expect(page.getByText(/demo checkout/i).first()).toBeVisible();
  await page.getByRole("button", { name: /choose annual/i }).click();
  await expect(page.getByRole("heading", { name: /activate the annual demo/i })).toBeVisible();
  await page.getByRole("button", { name: /not now/i }).click();
  await expect(page.getByText(/demo checkout/i).first()).toBeVisible();
});

test("mood, week check-in, memories and private journal search", async ({page}) => {
  await beginJournal(page);
  const mood = page.getByLabel(/how did you feel today/i);
  await mood.selectOption("Calm");
  await page.reload();
  await expect(mood).toHaveValue("Calm");
  await goto(page, "/#/sample/today");
  await page.getByText("On this day", {exact:true}).click();
  await expect(page.getByText(/days ago, you wrote/).first()).toBeVisible();
  await page.getByRole("button",{name:"Yes",exact:true}).click();
  await page.getByRole("button",{name:"Try another week"}).click();
  await page.getByRole("button",{name:"I tried it today"}).click();
  await expect(page.getByText("1 of 7 days completed")).toBeVisible();
  await goto(page, "/#/sample/history");
  await page.getByText("Talk to your journal",{exact:true}).click();
  await page.getByLabel(/Allow local search/).check();
  await page.getByRole("button",{name:/most common bad habits/}).click();
  await expect(page.getByText(/Source entries/).first()).toBeVisible();
  await page.getByLabel(/Allow local search/).uncheck();
  await expect(page.getByText(/Source entries/)).toHaveCount(0);
});
