import { expect, test } from "@playwright/test";

test.describe("landing smoke", () => {
  test("renders HabitaLink 360 hero and CTAs", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/HabitaLink 360/i);
    await expect(
      page.getByRole("heading", { level: 1, name: /HabitaLink/i }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("paragraph")
        .filter({ hasText: "Le logement accessible. Le financement maîtrisé." }),
    ).toBeVisible();

    // Button+Link (Base UI) exposes role=button, not link.
    await expect(
      page.getByRole("button", { name: /Accéder au portail citoyen/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Espace institutionnel/i }),
    ).toBeVisible();

    await page.getByRole("button", { name: /^Connexion$/i }).click();
    await expect(page).toHaveURL(/\/connexion/);
  });
});
