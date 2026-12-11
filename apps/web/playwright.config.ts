import { defineConfig, devices } from "@playwright/test";

/**
 * HabitaLink 360 — industrial E2E rails.
 *
 * Default project (`web-smoke`) is web-only: landing + connexion + axe.
 * Project `perf` measures TTFB/FCP via Performance API (port 3473 in CI).
 * Project `api-dependent` needs a live API (seeded); skipped unless
 * PLAYWRIGHT_API_READY=1 (local full-stack or a future CI service job).
 */
const PORT = Number(process.env.PLAYWRIGHT_PORT || 3471);
const BASE_URL =
  process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${PORT}`;
const apiReady = process.env.PLAYWRIGHT_API_READY === "1";
const isPerf = process.env.PLAYWRIGHT_PROJECT === "perf";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: !isPerf,
  forbidOnly: !!process.env.CI,
  // Perf uses median-of-N instead of retries (retries inflate CI time / flake).
  retries: isPerf ? 0 : process.env.CI ? 1 : 0,
  workers: isPerf ? 1 : process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]]
    : [["list"]],
  timeout: isPerf ? 60_000 : 30_000,
  expect: { timeout: 8_000 },
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
    locale: "fr-FR",
  },
  projects: [
    {
      name: "web-smoke",
      testMatch: /.*\.(smoke|a11y)\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "perf",
      testMatch: /.*\.perf\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "api-dependent",
      testMatch: /.*\.api\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
      // Only scheduled when API is intentionally up — never silently skipped as disabled.
      // Local: PLAYWRIGHT_API_READY=1 npm run test:e2e:api
      // CI web-only job runs `npm run test:e2e` which targets web-smoke only.
    },
  ],
  webServer: {
    command: `npx next start -H 127.0.0.1 -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ...process.env,
      // Build artifacts already produced; start only needs port binding.
      PORT: String(PORT),
    },
  },
  // api-dependent project is filtered at script level; when run via
  // `playwright test --project=api-dependent` without API, tests fail loudly
  // (no test.skip / no disabled suites to fake green).
  metadata: {
    apiReady,
    baseURL: BASE_URL,
    isPerf,
  },
});
