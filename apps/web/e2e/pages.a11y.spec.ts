import { test } from "@playwright/test";

import { expectNoSeriousA11yViolations } from "./helpers/a11y";

test.describe("axe a11y scans", () => {
  test("landing has no serious/critical WCAG 2.1 AA violations", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("heading", { level: 1, name: /HabitaLink/i }).waitFor();
    await expectNoSeriousA11yViolations(page, "landing");
  });

  test("connexion has no serious/critical WCAG 2.1 AA violations", async ({
    page,
  }) => {
    await page.goto("/connexion");
    await page.getByRole("heading", { level: 1, name: "Connexion" }).waitFor();
    await expectNoSeriousA11yViolations(page, "connexion");
  });
});
