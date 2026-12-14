import type { Page } from "@playwright/test";

/**
 * The key screenshots for a phase: at most 6 files in docs/screenshots/<phase>/,
 * each at 390 or 1440. Edit the list for the phase being reviewed (the pages
 * it changed). A shot may seed browser storage and act on the page first.
 * Phase 6a: the About timeline, the size calculator with a result, an open
 * FAQ, the contact page, the 404 and the About page on desktop.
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

export const SHOTS: readonly Shot[] = [
  { name: "about-timeline-phone", path: "/about", size: "phone", act: (page) => settle(page, "#craft-title") },
  {
    name: "size-calculator-phone",
    path: "/size-guide",
    size: "phone",
    act: async (page) => {
      await scrollTo(page, "#calculator-title");
      await page.locator("[data-foot-length]").fill("26.8");
      await page.getByRole("button", { name: "Find my size" }).click();
    },
  },
  {
    name: "faq-open",
    path: "/faq",
    size: "phone",
    act: async (page) => {
      await page.locator("[data-faq] button").nth(1).click();
    },
  },
  { name: "contact", path: "/contact", size: "desktop" },
  { name: "not-found", path: "/no-such-page", size: "phone", status: 404 },
  { name: "about-desktop", path: "/about", size: "desktop" },
];

export const MAX_SHOTS = 6;
