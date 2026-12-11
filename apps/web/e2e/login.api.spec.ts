import { expect, test } from "@playwright/test";

/**
 * API-dependent project — requires seeded FastAPI on the rewrite upstream.
 *
 * Run locally (API on :8765, web built):
 *   PLAYWRIGHT_API_READY=1 E2E_DEMO_PASSWORD='…' npm run test:e2e:api
 *
 * Password comes from E2E_DEMO_PASSWORD only (never hardcoded in the app bundle).
 */
test.describe("demo login (API)", () => {
  test.beforeAll(() => {
    if (process.env.PLAYWRIGHT_API_READY !== "1") {
      throw new Error(
        "api-dependent project requires PLAYWRIGHT_API_READY=1 and a seeded API. " +
          "Use: PLAYWRIGHT_API_READY=1 E2E_DEMO_PASSWORD=… npm run test:e2e:api",
      );
    }
    if (!process.env.E2E_DEMO_PASSWORD) {
      throw new Error(
        "api-dependent login requires E2E_DEMO_PASSWORD (do not embed secrets in source).",
      );
    }
  });

  test("citoyen demo can sign in and reach citizen space", async ({ page }) => {
    await page.goto("/connexion");

    await page
      .getByLabel(/E-mail ou téléphone/i)
      .fill("citoyen@demo.habitalink.local");
    await page
      .getByLabel(/^Mot de passe$/i)
      .fill(process.env.E2E_DEMO_PASSWORD!);
    await page.getByRole("button", { name: /Se connecter/i }).click();

    await expect(page).toHaveURL(/\/citoyen/, { timeout: 20_000 });
  });
});
