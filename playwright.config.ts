import { defineConfig } from "@playwright/test";

/**
 * UI tests run against a production build served on port 3100 (`npm run build` first).
 * - PW_BASE_URL: test an already running server instead (e.g. `next dev`).
 * - CHROME_PATH: use a specific Chromium/Chrome executable instead of Playwright's bundled browser.
 */
const baseURL = process.env.PW_BASE_URL ?? "http://localhost:3100";

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  // many tests re-render 1,644 campaigns per interaction; leave headroom when workers run in parallel
  expect: { timeout: 10_000 },
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL,
    locale: "en-GB",
    viewport: { width: 1536, height: 766 },
    deviceScaleFactor: 1.25,
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: process.env.PW_BASE_URL
    ? undefined
    : {
        command: "npm run start -- -p 3100",
        url: "http://localhost:3100/pacing",
        reuseExistingServer: true,
        timeout: 60_000,
      },
});
