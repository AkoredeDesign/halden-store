import type { Page } from "@playwright/test";

/**
 * The key screenshots for a phase: at most 6 files in docs/screenshots/<phase>/,
 * each at 390 or 1440. Edit the list for the phase being reviewed (the pages
 * it changed). A shot may seed browser storage and act on the page first.
 * Phase 7a (first real images): the hero and New arrivals on a phone, a
 * collection page and a product gallery on a phone, the home collection tiles
 * on desktop and the cart drawer with a line.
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

const CART = {
  "halden:cart": [
    { variantId: "gid://halden/ProductVariant/ashby-stone-42", handle: "ashby", colour: "stone", size: "42", quantity: 1, unitPrice: { amount: "129.00", currencyCode: "USD" } },
  ],
};

export const SHOTS: readonly Shot[] = [
  { name: "home-hero-phone", path: "/", size: "phone" },
  {
    name: "home-new-arrivals-phone",
    path: "/",
    size: "phone",
    act: async (page) => {
      await settle(page, "#new-arrivals-title");
      await page.waitForTimeout(400); // let the last scroll's reveal settle
    },
  },
  { name: "collection-court-phone", path: "/collections/court", size: "phone" },
  { name: "product-gallery-phone", path: "/products/ashby", size: "phone" },
  {
    name: "home-collections-desktop",
    path: "/",
    size: "desktop",
    act: async (page) => {
      await settle(page, "#collections-title");
      await page.waitForTimeout(400); // let the last scroll's reveal settle
    },
  },
  {
    name: "cart-drawer-desktop",
    path: "/collections/all",
    size: "desktop",
    storage: { local: CART },
    act: async (page) => {
      await page.locator("[data-cart-target]").click();
      await page.locator('[data-cart-drawer][data-open="true"] [data-cart-line]').first().waitFor();
      await page.waitForTimeout(600); // drawer slide-in
    },
  },
];

export const MAX_SHOTS = 6;
