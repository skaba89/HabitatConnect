/**
 * HabitaLink 360 — performance budgets (flake-resistant CI gate).
 *
 * Measured via Navigation Timing + Paint Timing (Performance API) against
 * a production `next start` build — not Lighthouse (intentionally omitted:
 * Lighthouse CI is noisy on shared runners and fails the leadership need
 * for a reliable gate).
 *
 * Thresholds target GHA ubuntu-latest + Chromium headless variance:
 * - TTFB 2000 ms: `next start` static/SSR response is typically ≪ 500 ms
 *   locally; 2 s leaves ~4× headroom for runner contention while still
 *   failing multi-second cold-start / middleware regressions.
 * - FCP 4000 ms: first paint with CSS/fonts on cold Chromium is usually
 *   < 1.5 s locally; 4 s tolerates CPU steal without masking a heavy
 *   client bundle or blocking font regression.
 *
 * Override locally with PERF_BUDGET_TTFB_MS / PERF_BUDGET_FCP_MS.
 */

export const PERF_BUDGETS = {
  /** Max time from requestStart → responseStart (ms). */
  ttfbMs: Number(process.env.PERF_BUDGET_TTFB_MS || 2000),
  /** Max First Contentful Paint startTime (ms). */
  fcpMs: Number(process.env.PERF_BUDGET_FCP_MS || 4000),
  /** Samples after one discarded warm-up; median is asserted. */
  samples: Number(process.env.PERF_SAMPLES || 3),
} as const;

export type PerfMetrics = {
  ttfbMs: number;
  fcpMs: number;
};
