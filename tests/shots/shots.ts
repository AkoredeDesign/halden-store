import type { Page } from "@playwright/test";

/**
 * The key screenshots for a phase: at most 6 files in docs/screenshots/<phase>/,
 * each at 390 or 1440. Edit the list for the phase being reviewed (the pages
 * it changed). A shot may seed browser storage and act on the page first.
 * Phase 6b: the pinned materials story (390 and 1440, second panel), the
 * search overlay with results, the /search page, /favourites with saved shoes
 * and a product page with the heart pressed.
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

/**
 * The pinned materials story at its middle panel: the section reserves 250svh and the stage pins for
 * 150svh, so its top plus 75% of the viewport height is halfway through. (The title sits in the sticky
 * stage, so scrolling to it lands at the end of the pinned range.)
 */
async function storyMiddle(page: Page) {
  await settle(page, "#materials-title");
  await page.evaluate(() => {
    const section = document.querySelector('[aria-labelledby="materials-title"]')!;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top + window.innerHeight * 0.75);
  });
  await page.waitForTimeout(400); // let the scrubbed slide settle at this scroll position
}

export const SHOTS: readonly Shot[] = [
  {
    name: "story-phone",
    path: "/",
    size: "phone",
    act: (page) => storyMiddle(page),
  },
  {
    name: "story-desktop",
    path: "/",
    size: "desktop",
    act: (page) => storyMiddle(page),
  },
  {
    name: "search-overlay-phone",
    path: "/collections/all",
    size: "phone",
    act: async (page) => {
      await page.getByRole("link", { name: "Search", exact: true }).click();
      await page.getByRole("combobox", { name: "Search the shoes" }).fill("ash");
      await page.getByRole("listbox").getByRole("option").first().waitFor();
    },
  },
  { name: "search-page-desktop", path: "/search?q=suede", size: "desktop" },
  { name: "favourites-phone", path: "/favourites", size: "phone", storage: { local: { "halden:favourites": [{ handle: "ashby", colour: "stone" }, { handle: "ellis", colour: "sand" }, { handle: "soren", colour: "sand" }] } } },
  { name: "product-saved-desktop", path: "/products/ashby", size: "desktop", storage: { local: { "halden:favourites": [{ handle: "ashby", colour: "stone" }, { handle: "ellis", colour: "sand" }, { handle: "soren", colour: "sand" }] } } },
];

export const MAX_SHOTS = 6;
