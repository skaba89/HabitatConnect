import { expect, test } from "@playwright/test";

/**
 * API-dependent project — requires seeded FastAPI on the rewrite upstream.
 *
 * Run locally (API on :8765, web built):
 *   PLAYWRIGHT_API_READY=1 npm run test:e2e:api
 *
 * Not part of the default CI `e2e` job (web-only smoke). Do not `test.skip`
 * to force green — omit the project from the CI command instead.
 */
test.describe("demo login (API)", () => {
  test.beforeAll(() => {
    if (process.env.PLAYWRIGHT_API_READY !== "1") {
      throw new Error(
        "api-dependent project requires PLAYWRIGHT_API_READY=1 and a seeded API. " +
          "Use: PLAYWRIGHT_API_READY=1 npm run test:e2e:api",
      );
    }
  });

  test("citoyen demo can sign in and reach citizen space", async ({ page }) => {
    await page.goto("/connexion");

    await page
      .getByLabel(/E-mail ou téléphone/i)
      .fill("citoyen@demo.habitalink.local");
    await page.getByLabel(/^Mot de passe$/i).fill("HabitaLink!2026");
    await page.getByRole("button", { name: /Se connecter/i }).click();

    await expect(page).toHaveURL(/\/citoyen/, { timeout: 20_000 });
  });
});
