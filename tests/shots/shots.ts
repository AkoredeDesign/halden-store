import type { Page } from "@playwright/test";

/**
 * The key screenshots for a phase: at most 6 files in docs/screenshots/<phase>/,
 * each at 390 or 1440. Edit the list for the phase being reviewed (the pages
 * it changed). A shot may seed browser storage and act on the page first.
 * Phase 7b step 3 (phase-7b-2): the footer (social under the newsletter, one
 * notice line, brand icons, ruled newsletter field) at 1440 and 390, and the
 * desktop hero headline on two lines at 1440 and 1280.
 */

export const SHOT_SIZES = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1440, height: 900 },
  /** Smaller laptop, for desktop layout checks (no video at this size). */
  laptop: { width: 1280, height: 800 },
} as const;

export interface Shot {
  name: string;
  path: string;
  size: keyof typeof SHOT_SIZES;
  /** Storage written before the page loads. */
  storage?: { local?: Record<string, unknown>; session?: Record<string, unknown> };
  /** Expected status when not 2xx or 3xx (the 404 page). */
  status?: number;
  /** Capture only this element, in full (from a full-page capture). */
  clip?: string;
  /** Run after load, before the screenshot. */
  act?: (page: Page) => Promise<void>;
}

/** Scrolls an element to just below the header and lets its reveal finish. */
async function scrollTo(page: Page, selector: string, block: "start" | "center" = "start") {
  await page.locator(selector).first().evaluate((el, where) => {
    el.scrollIntoView({ block: where, behavior: "instant" });
    if (where === "start") window.scrollBy(0, -88);
  }, block);
}

/** Scrolls the whole page once so play-once reveals and the drawn line have run, then goes to the selector. */
async function settle(page: Page, selector: string, block: "start" | "center" = "start") {
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= total; y += 400) await page.evaluate((top) => window.scrollTo(0, top), y);
  await scrollTo(page, selector, block);
}

/** Footer: the whole page scrolled once (reveals done, header hidden), footer in view. */
async function footer(page: Page) {
  await settle(page, "footer");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(400); // let the wordmark reveal settle
}

export const SHOTS: readonly Shot[] = [
  { name: "footer-desktop", path: "/", size: "desktop", clip: "footer", act: footer },
  { name: "footer-phone", path: "/", size: "phone", clip: "footer", act: footer },
  { name: "home-hero-desktop", path: "/", size: "desktop" },
  { name: "home-hero-laptop", path: "/", size: "laptop" },
];

export const MAX_SHOTS = 6;
