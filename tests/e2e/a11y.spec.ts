import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const SCREENS = [
  ["welcome", "/#/welcome"],
  ["today", "/#/today"],
  ["history", "/#/history"],
  ["sample patterns", "/#/sample/patterns"],
  ["calendar", "/#/calendar"],
  ["settings", "/#/settings"],
  ["plans", "/#/plans"],
  ["safety", "/#/safety?mode=high"],
];

async function goto(page: import("@playwright/test").Page, route: string) {
  await page.goto(route);
  await page.waitForSelector('body[data-morrow-ready="true"]', { timeout: 8000 });
}

test("core screens have no serious accessibility problems", async ({ page }) => {
  for (const [name, route] of SCREENS) {
    await goto(page, route);
    await page.waitForTimeout(250);
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    expect(
      serious.length,
      `${name} (${route}) serious violations:\n${JSON.stringify(serious, null, 2)}`,
    ).toBe(0);
  }
});

test("the phone layout has no serious accessibility problems", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [name, route] of [
    ["phone welcome", "/#/welcome"],
    ["phone today", "/#/today"],
    ["phone sample patterns", "/#/sample/patterns"],
    ["phone settings", "/#/settings"],
  ] as const) {
    await goto(page, route);
    await page.waitForTimeout(250);
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    expect(
      serious.length,
      `${name} (${route}) serious violations:\n${JSON.stringify(serious, null, 2)}`,
    ).toBe(0);
  }
});

test("the dark theme keeps the same contrast and labels", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  for (const [name, route] of [
    ["dark welcome", "/#/welcome"],
    ["dark sample patterns", "/#/sample/patterns"],
    ["dark calendar", "/#/calendar"],
    ["dark settings", "/#/settings"],
    ["dark safety", "/#/safety?mode=high"],
  ] as const) {
    await goto(page, route);
    await page.waitForTimeout(250);
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    expect(
      serious.length,
      `${name} (${route}) serious violations:\n${JSON.stringify(serious, null, 2)}`,
    ).toBe(0);
  }
});
