import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end UI ↔ API checks (`npm run test:e2e`).
 * Runs against the local dev server (web + API on :8080), which uses the `.env` database.
 * Specs are `e2e/*.e2e.ts` so Vitest never picks them up.
 */
export default defineConfig({
  testDir: "e2e",
  testMatch: /.*\.e2e\.ts$/,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  // The database is shared and remote: keep the load (and rate-limit noise) low.
  workers: 2,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "e2e/.report" }]],
  outputDir: "e2e/.results",
  globalTeardown: "./e2e/global-teardown.ts",
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://localhost:8080",
    locale: "en-US",
    timezoneId: "America/Mazatlan",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:8080",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
