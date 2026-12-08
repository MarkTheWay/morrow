import { defineConfig } from "@playwright/test";

/**
 * A fixed port invites a collision: another dev server on this machine can
 * answer first, and the suite would silently test the wrong app. One random
 * port is chosen by the parent process and inherited by every worker, so the
 * whole run shares it while the server is always ours.
 */
const port = process.env.MORROW_E2E_PORT
  ? Number(process.env.MORROW_E2E_PORT)
  : (() => {
      const chosen = 43_000 + Math.floor(Math.random() * 2_000);
      process.env.MORROW_E2E_PORT = String(chosen);
      return chosen;
    })();
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["line"]],
  use: {
    baseURL,
    channel: "chrome",
    headless: true,
    viewport: { width: 1440, height: 1000 },
    trace: "retain-on-failure",
    // The voice journey records real audio from Chrome's fake microphone.
    // Nothing leaves the browser: the transcribe route is mocked in the test.
    permissions: ["microphone"],
    launchOptions: {
      args: [
        "--use-fake-ui-for-media-stream",
        "--use-fake-device-for-media-stream",
        "--autoplay-policy=no-user-gesture-required",
      ],
    },
  },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
