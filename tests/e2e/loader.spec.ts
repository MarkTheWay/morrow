import { expect, test } from "@playwright/test";

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test("signature loader with " + reducedMotion, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now() + 1500));
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const logo = page.locator(".preloader .morrow-logo");
    await expect(logo).toBeVisible();
    await expect(page.locator(".preloader")).not.toContainText("%");
    const delays = await logo.evaluate(svg => svg.getAnimations({ subtree: true })
      .map(a => a.effect?.getTiming().delay));
    expect(delays).toEqual(reducedMotion === "reduce" ? [] : [0, 300, 450, 490, 610, 725, 875, 915, 1140]);
    await expect(page.locator(".vana-logo .morrow-logo").first()).toBeAttached();
    await page.clock.runFor(5000);
    await expect(logo).toHaveCount(0);
    await expect(page.locator("body")).toHaveAttribute("data-morrow-ready", "true");
  });
}
