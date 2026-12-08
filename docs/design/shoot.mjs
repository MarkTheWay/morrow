import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const out = join(root, ".review");
mkdirSync(out, { recursive: true });

const screens = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["welcome", "today", "reading", "time", "calendar", "settings", "safety", "plans"];

const viewports = {
  desktop: { width: 1440, height: 1000 },
  tablet: { width: 768, height: 1024 },
  phone: { width: 390, height: 844 },
};

const browser = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
});

for (const [name, viewport] of Object.entries(viewports)) {
  const page = await browser.newPage({ viewport: viewport, deviceScaleFactor: 1 });
  for (const screen of screens) {
    await page.goto(`file:///${join(here, "screens", `${screen}.html`).replaceAll("\\", "/")}`, {
      waitUntil: "networkidle",
    });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: join(out, `${screen}-${name}.png`),
      fullPage: false,
    });
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollHeight: document.documentElement.scrollHeight,
      clientHeight: document.documentElement.clientHeight,
    }));
    console.log(name, screen, metrics);
  }
  await page.close();
}

await browser.close();
