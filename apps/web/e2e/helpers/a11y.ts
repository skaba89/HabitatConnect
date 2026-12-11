import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

type A11yOptions = {
  /** Optional CSS includes — keep scans focused on interactive UX. */
  include?: string[];
  /** Optional CSS excludes — e.g. known demo-only chrome with tracked debt. */
  exclude?: string[];
};

/**
 * Neutralize decorative atmosphere + CSS motion so axe color sampling is
 * stable (overlays otherwise pollute contrast ratios intermittently).
 */
async function stabilizeForAxe(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addStyleTag({
    content: `
      [aria-hidden="true"] {
        opacity: 0 !important;
        visibility: hidden !important;
      }
      *, *::before, *::after {
        animation: none !important;
        animation-delay: 0s !important;
        transition: none !important;
      }
    `,
  });
}

/**
 * Lightweight axe scan — WCAG 2.1 A/AA, serious+critical only.
 * Keeps CI flake-resistant by ignoring minor/moderate noise.
 */
export async function expectNoSeriousA11yViolations(
  page: Page,
  label: string,
  options: A11yOptions = {},
) {
  await stabilizeForAxe(page);

  let builder = new AxeBuilder({ page }).withTags([
    "wcag2a",
    "wcag2aa",
    "wcag21a",
    "wcag21aa",
  ]);

  for (const sel of options.include ?? []) {
    builder = builder.include(sel);
  }
  for (const sel of options.exclude ?? []) {
    builder = builder.exclude(sel);
  }

  const results = await builder.analyze();

  const serious = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );

  const summary = serious
    .map(
      (v) =>
        `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s)) — ${v.helpUrl}`,
    )
    .join("\n");

  expect(serious, `a11y ${label}:\n${summary || "(none)"}`).toEqual([]);
}
