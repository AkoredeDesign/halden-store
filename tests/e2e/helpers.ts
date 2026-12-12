import type { ConsoleMessage, Page, TestInfo } from "@playwright/test";

export const widths = [320, 390, 768, 1440] as const;

export function mode(testInfo: TestInfo): "dev" | "start" {
  return testInfo.config.metadata.mode === "dev" ? "dev" : "start";
}

/** Collects console errors and uncaught page errors. */
export function watchConsole(page: Page, expectedStatus = 200) {
  const errors: string[] = [];
  page.on("console", (message: ConsoleMessage) => {
    if (message.type() !== "error") return;
    // The 404 page's own document response is logged by Chrome as a failed resource.
    if (expectedStatus === 404 && message.text().includes("status of 404")) return;
    errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

/** Waits until the hero load sequence has finished (or was skipped under reduced motion). */
export async function waitForHero(page: Page) {
  await page.waitForSelector("[data-hero-ready]", { state: "attached" });
}

/**
 * Scrolls through the whole page in steps so every once-only reveal fires,
 * calling `atEachStep` after each step, then returns to the top.
 */
export async function scrollThrough(page: Page, atEachStep?: () => Promise<void>) {
  const { height, total } = await page.evaluate(() => ({
    height: window.innerHeight,
    total: document.documentElement.scrollHeight,
  }));
  for (let y = 0; y <= total; y += Math.round(height / 2)) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(120);
    if (atEachStep) await atEachStep();
  }
  // Let the last reveals finish (600 ms slow token plus stagger).
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
}

/** Horizontal overflow of the document, in px (0 means none). */
export function horizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

/** Starts summing layout shifts (excluding those after input). Read with readCls. */
export async function startCls(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __cls: number };
    w.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
        if (!entry.hadRecentInput) w.__cls += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
}

export function readCls(page: Page) {
  return page.evaluate(() => (window as unknown as { __cls: number }).__cls);
}

/**
 * Layout shift budget per viewport width (Phase 2 font decision, BUILD-PLAN.md):
 * fonts use display "swap", which costs a tiny shift on desktop only as the
 * nav and headings take the web font. Phones (390 and 320) must stay exactly 0;
 * 1440 must stay under 0.001.
 */
export function clsLimit(width: number): { max: number; exact: boolean } {
  return width >= 1024 ? { max: 0.001, exact: false } : { max: 0, exact: true };
}

/** Sizes the CLS checks run at. */
export const clsSizes = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
] as const;
