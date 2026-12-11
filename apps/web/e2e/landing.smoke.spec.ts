import { expect, test } from "@playwright/test";

test.describe("landing smoke", () => {
  test("renders HabitaLink 360 hero, sections and CTAs", async ({ page }) => {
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

    await expect(
      page.getByRole("button", { name: /Portail citoyen/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Espace institutionnel/i }),
    ).toBeVisible();

    await expect(
      page.locator("#hero-title").locator("..").getByText("Société internationale"),
    ).toBeVisible();
    await expect(page.locator("#solutions")).toBeVisible();
    await expect(page.locator("#parcours")).toBeVisible();
    await expect(page.locator("#presence")).toBeVisible();
    await expect(page.locator("#contact")).toBeVisible();
    await expect(page.locator("#faq")).toBeVisible();

    await page.getByRole("button", { name: /^Connexion$/i }).first().click();
    await expect(page).toHaveURL(/\/connexion/);
  });

  test("FR/EN locale toggle updates hero copy", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("group", { name: /Langue/i }).getByRole("button", { name: /^en$/i }).click();
    await expect(page.getByText("Accessible housing. Controlled financing.")).toBeVisible();
    await page.getByRole("group", { name: /Langue/i }).getByRole("button", { name: /^fr$/i }).click();
    await expect(page.getByText("Le logement accessible. Le financement maîtrisé.")).toBeVisible();
  });
});
