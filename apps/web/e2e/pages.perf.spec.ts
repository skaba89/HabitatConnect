import { test } from "@playwright/test";

import { assertWithinBudgets, measureMedianPerf } from "./helpers/perf";

/**
 * Performance smoke — landing + connexion only.
 * Budgets: see helpers/perf-budgets.ts (TTFB / FCP via Performance API).
 */
test.describe("performance budgets", () => {
  // Serial + single worker (config) avoids cross-test CPU contention on CI.
  test.describe.configure({ mode: "serial" });

  test("landing median TTFB/FCP within budget", async ({ page }) => {
    const metrics = await measureMedianPerf(page, "/", async (p) => {
      await p.getByRole("heading", { level: 1, name: /HabitaLink/i }).waitFor();
    });
    assertWithinBudgets("landing /", metrics);
  });

  test("connexion median TTFB/FCP within budget", async ({ page }) => {
    const metrics = await measureMedianPerf(page, "/connexion", async (p) => {
      await p.getByRole("heading", { level: 1, name: "Connexion" }).waitFor();
    });
    assertWithinBudgets("connexion /connexion", metrics);
  });
});
