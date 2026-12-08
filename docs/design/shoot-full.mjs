import { chromium } from "playwright-core";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const screen = process.argv[2] || "today";
const width = Number(process.argv[3] || 1440);
const theme = process.argv[4] || null;

const browser = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
});
const page = await browser.newPage({
  viewport: { width, height: width < 600 ? 844 : 1000 },
  deviceScaleFactor: 1,
});
if (theme) {
  await page.addInitScript((value) => {
    try {
      localStorage.setItem("morrow-mockup-theme", value);
    } catch {}
  }, theme);
}
await page.goto(`file:///${join(here, "screens", `${screen}.html`).replaceAll("\\", "/")}`, {
  waitUntil: "networkidle",
});
await page.evaluate(() => document.fonts.ready);
await page.screenshot({
  path: join(root, ".review", `${screen}-${width}${theme ? `-${theme}` : ""}-full.png`),
  fullPage: true,
});
await browser.close();
