import { expect, type Page } from "@playwright/test";

import { PERF_BUDGETS, type PerfMetrics } from "./perf-budgets";

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1]! + sorted[mid]!) / 2;
  }
  return sorted[mid]!;
}

/**
 * Wait until Navigation Timing + FCP paint entries exist, then read them.
 * Heading visibility alone can race Paint Timing registration in Chromium.
 */
export async function readPerfMetrics(page: Page): Promise<PerfMetrics> {
  await page.waitForFunction(() => {
    const nav = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    const fcp = performance
      .getEntriesByType("paint")
      .find((p) => p.name === "first-contentful-paint");
    return Boolean(
      nav &&
        Number.isFinite(nav.responseStart) &&
        Number.isFinite(nav.requestStart) &&
        fcp &&
        Number.isFinite(fcp.startTime),
    );
  });

  return page.evaluate(() => {
    const nav = performance.getEntriesByType(
      "navigation",
    )[0] as PerformanceNavigationTiming;
    const fcp = performance
      .getEntriesByType("paint")
      .find((p) => p.name === "first-contentful-paint")!;

    return {
      ttfbMs: nav.responseStart - nav.requestStart,
      fcpMs: fcp.startTime,
    };
  });
}

async function navigateAndMeasure(
  page: Page,
  path: string,
  ready: (page: Page) => Promise<void>,
): Promise<PerfMetrics> {
  // Full document load — more reliable paint entries than domcontentloaded.
  await page.goto(path, { waitUntil: "load" });
  await ready(page);
  return readPerfMetrics(page);
}

/**
 * Warm once (discarded), then sample N navigations and return medians.
 * Median + warm-up is the flake resistance strategy (not Lighthouse retries).
 */
export async function measureMedianPerf(
  page: Page,
  path: string,
  ready: (page: Page) => Promise<void>,
): Promise<PerfMetrics> {
  // Warm-up: Chromium / Next static asset first-hit cost.
  await navigateAndMeasure(page, path, ready);

  const samples: PerfMetrics[] = [];
  for (let i = 0; i < PERF_BUDGETS.samples; i += 1) {
    samples.push(await navigateAndMeasure(page, path, ready));
  }

  return {
    ttfbMs: median(samples.map((s) => s.ttfbMs)),
    fcpMs: median(samples.map((s) => s.fcpMs)),
  };
}

export function assertWithinBudgets(
  label: string,
  metrics: PerfMetrics,
): void {
  // Soft log for CI evidence without depending on reporter plugins.
  console.log(
    `[perf] ${label} median TTFB=${metrics.ttfbMs.toFixed(0)}ms ` +
      `(budget ${PERF_BUDGETS.ttfbMs}) FCP=${metrics.fcpMs.toFixed(0)}ms ` +
      `(budget ${PERF_BUDGETS.fcpMs}) n=${PERF_BUDGETS.samples}`,
  );

  expect(
    metrics.ttfbMs,
    `${label} TTFB ${metrics.ttfbMs.toFixed(0)}ms exceeds budget ${PERF_BUDGETS.ttfbMs}ms`,
  ).toBeLessThanOrEqual(PERF_BUDGETS.ttfbMs);

  expect(
    metrics.fcpMs,
    `${label} FCP ${metrics.fcpMs.toFixed(0)}ms exceeds budget ${PERF_BUDGETS.fcpMs}ms`,
  ).toBeLessThanOrEqual(PERF_BUDGETS.fcpMs);
}
