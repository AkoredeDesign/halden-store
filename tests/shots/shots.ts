import type { Page } from "@playwright/test";

/**
 * The key screenshots for a phase: at most 6 files in docs/screenshots/<phase>/,
 * each at 390 or 1440. Edit the list for the phase being reviewed (the pages
 * it changed). A shot may seed browser storage and act on the page first.
 * Phase 7b (Plus Jakarta Sans, hero, promise strip, no tinted boxes): the
 * hero and the promise strip at 390 and 1440, About materials and
 * collections on a phone, and the size guide's measuring steps on a phone.
 */

export const SHOT_SIZES = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1440, height: 900 },
} as const;

export interface Shot {
  name: string;
  path: string;
  size: keyof typeof SHOT_SIZES;
  /** Storage written before the page loads. */
  storage?: { local?: Record<string, unknown>; session?: Record<string, unknown> };
  /** Expected status when not 2xx or 3xx (the 404 page). */
  status?: number;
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

/** Promise strip in the middle of the screen, rules drawn. */
async function promiseStrip(page: Page) {
  await settle(page, "[data-promise-strip]", "center");
  await page.waitForTimeout(400); // let the last scroll's reveal settle
}

export const SHOTS: readonly Shot[] = [
  { name: "home-hero-phone", path: "/", size: "phone" },
  { name: "home-hero-desktop", path: "/", size: "desktop" },
  { name: "home-promises-phone", path: "/", size: "phone", act: promiseStrip },
  { name: "home-promises-desktop", path: "/", size: "desktop", act: promiseStrip },
  {
    name: "about-materials-phone",
    path: "/about",
    size: "phone",
    act: async (page) => {
      await settle(page, "[data-material-card]");
      await page.waitForTimeout(400);
    },
  },
  {
    name: "size-guide-measure-phone",
    path: "/size-guide",
    size: "phone",
    act: async (page) => {
      await settle(page, "#measure-title");
      await page.waitForTimeout(400);
    },
  },
];

export const MAX_SHOTS = 6;
