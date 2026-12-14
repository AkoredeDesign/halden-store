import type { Page } from "@playwright/test";

/**
 * The key screenshots for a phase: at most 6 files in docs/screenshots/<phase>/,
 * each at 390 or 1440. Edit the list for the phase being reviewed (the pages
 * it changed). A shot may seed browser storage and act on the page first.
 * Phase 5: the reviews summary, filters, fit meter and form on a phone; cards
 * with stars and the reviews section on desktop.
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
  /** Run after load, before the screenshot. */
  act?: (page: Page) => Promise<void>;
}

/** Scrolls an element to just below the header and waits for its entry motion to finish. */
async function scrollTo(page: Page, selector: string, block: "start" | "center" = "start") {
  await page.locator(selector).first().evaluate((el, where) => {
    el.scrollIntoView({ block: where, behavior: "instant" });
    if (where === "start") window.scrollBy(0, -88);
  }, block);
  // The summary's entry motion has started (the runner then waits for it to end).
  await page.waitForFunction(() => document.querySelector("[data-review-summary]")?.getAttribute("data-play") !== "pending");
}

export const SHOTS: readonly Shot[] = [
  {
    name: "reviews-summary",
    path: "/products/ashby",
    size: "phone",
    act: (page) => scrollTo(page, "#reviews-heading"),
  },
  {
    name: "reviews-filtered",
    path: "/products/marlo?rfit=small",
    size: "phone",
    act: async (page) => {
      await page.locator('[data-rating-bar="4"]').click();
      await scrollTo(page, "[data-review-toolbar]");
    },
  },
  {
    name: "fit-meter",
    path: "/products/soren",
    size: "phone",
    act: (page) => scrollTo(page, "[data-fit-meter]", "center"),
  },
  {
    name: "review-form",
    path: "/products/tobin",
    size: "phone",
    act: async (page) => {
      await scrollTo(page, "[data-review-writer]");
      await page.locator("[data-review-form-toggle]").click();
      await page.locator('[data-star-input] label').nth(3).click();
    },
  },
  { name: "cards-with-stars", path: "/collections/all", size: "desktop", act: (page) => scrollTo(page, "[data-card-rating]", "center") },
  {
    name: "reviews-desktop",
    path: "/products/ellis",
    size: "desktop",
    act: (page) => scrollTo(page, "#reviews-heading"),
  },
];

export const MAX_SHOTS = 6;
