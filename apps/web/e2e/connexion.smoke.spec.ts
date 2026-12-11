import { expect, test } from "@playwright/test";

test.describe("connexion smoke", () => {
  test("renders login form with demo hints", async ({ page }) => {
    await page.goto("/connexion");

    await expect(
      page.getByRole("heading", { level: 1, name: "Connexion" }),
    ).toBeVisible();
    await expect(page.getByLabel(/E-mail ou téléphone/i)).toBeVisible();
    await expect(page.getByLabel(/^Mot de passe$/i)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Se connecter/i }),
    ).toBeVisible();

    // Demo credentials are prefilled for institutional demos — assert presence
    // without calling the API (web-only smoke).
    await expect(page.getByLabel(/E-mail ou téléphone/i)).toHaveValue(
      /@demo\.habitalink\.local/,
    );
    await expect(page.getByText(/Accès démonstration/i)).toBeVisible();
  });

  test("client-side validation when fields cleared", async ({ page }) => {
    await page.goto("/connexion");

    await page.getByLabel(/E-mail ou téléphone/i).fill("");
    await page.getByLabel(/^Mot de passe$/i).fill("");
    await page.getByRole("button", { name: /Se connecter/i }).click();

    // Prefer text filter: Next.js also injects an empty route-announcer alert.
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: /identifiant et le mot de passe/i }),
    ).toBeVisible();
  });
});
