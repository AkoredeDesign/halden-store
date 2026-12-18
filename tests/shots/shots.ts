import type { Page } from "@playwright/test";

/**
 * The key screenshots for a phase: at most 6 files in docs/screenshots/<phase>/,
 * each at 390 or 1440. Edit the list for the phase being reviewed (the pages
 * it changed). A shot may seed browser storage and act on the page first.
 * Earlier sets: Phase 7b step 4 (phase-7b-3): the new hero (page colour, giant HALDEN, shoe
 * in front) at 390, 768 and 1440, and the cleaned cut-out edges over espresso
 * (toe, heel tab, laces) as one image.
 */

export const SHOT_SIZES = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1440, height: 900 },
  /** Smaller laptop, for desktop layout checks (no video at this size). */
  laptop: { width: 1280, height: 800 },
  /** Tablet, for layout checks (no video at this size). */
  tablet: { width: 768, height: 1024 },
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
  /** With clip: keep the fixed header visible (a header crop). */
  keepHeader?: boolean;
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

/** Footer: the whole page scrolled once (reveals done, header hidden), footer in view. Exported for later phases. */
export async function footer(page: Page) {
  await settle(page, "footer");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(400); // let the wordmark reveal settle
}

/**
 * Hero cut-out edges (Phase 7b step 4): the hero image as served to a 2x
 * screen at 1440 (the srcset candidate for twice its on-page width), over the
 * wordmark espresso, in three crops (toe, heel tab, laces), magnified 3x with
 * square pixels so the edge itself is visible. Crop centres in px of the
 * 2000 x 2500 cut-out canvas.
 */
export async function edgeZoom(page: Page) {
  await page.evaluate(async () => {
    const ZOOM = 3;
    const PANEL = 440;
    const crops = [
      { label: "Toe", x: 250, y: 1600 },
      { label: "Heel tab", x: 1690, y: 760 },
      { label: "Laces", x: 1000, y: 860 },
    ];
    const img = document.querySelector<HTMLImageElement>("[data-hero-shoe] img")!;
    const twice = img.offsetWidth * 2;
    const candidates = img.srcset
      .split(", ")
      .map((entry) => entry.trim().split(" "))
      .map(([url, w]) => ({ url, w: Number.parseInt(w, 10) }))
      .sort((a, b) => a.w - b.w);
    const src = (candidates.find((c) => c.w >= twice) ?? candidates[candidates.length - 1]).url;
    // Crop centres are in px of the full 2000 px canvas (the width attribute), not of the loaded variant.
    const scale = (twice * ZOOM) / Number(img.getAttribute("width"));
    const root = getComputedStyle(document.documentElement);
    const overlay = document.createElement("div");
    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      zIndex: "99999",
      display: "flex",
      gap: "24px",
      alignItems: "center",
      justifyContent: "center",
      background: root.getPropertyValue("--color-page"),
      fontFamily: root.getPropertyValue("--font-body"),
    });
    for (const crop of crops) {
      const figure = document.createElement("figure");
      Object.assign(figure.style, { margin: "0", display: "grid", gap: "12px", color: root.getPropertyValue("--color-text") });
      const frame = document.createElement("div");
      Object.assign(frame.style, {
        position: "relative",
        width: `${PANEL}px`,
        height: `${PANEL}px`,
        overflow: "hidden",
        background: root.getPropertyValue("--color-text"),
      });
      const zoomed = document.createElement("img");
      zoomed.src = src;
      Object.assign(zoomed.style, {
        position: "absolute",
        maxWidth: "none",
        width: `${twice * ZOOM}px`,
        left: `${PANEL / 2 - crop.x * scale}px`,
        top: `${PANEL / 2 - crop.y * scale}px`,
        imageRendering: "pixelated",
      });
      frame.append(zoomed);
      const caption = document.createElement("figcaption");
      caption.textContent = `${crop.label}: 2x render, zoom ${ZOOM}x, on espresso`;
      figure.append(frame, caption);
      overlay.append(figure);
    }
    document.body.append(overlay);
    await Promise.all([...overlay.querySelectorAll("img")].map((el) => el.decode()));
  });
}

/** Waits until the hero letters have risen in the wordmark font. */
async function heroSettled(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.locator("[data-hero][data-hero-ready][data-letters-ready]").waitFor();
  await page.waitForTimeout(1200); // let the letters finish rising
}

/**
 * Phase 7b step 6 (phase-7b-4): the wordmark in Cormorant Garamond 500. Hero
 * at 390 and 1440, the header at 1440 (crop), the footer at 390.
 */
export const SHOTS: readonly Shot[] = [
  { name: "home-hero-phone", path: "/", size: "phone", act: heroSettled },
  { name: "home-hero-desktop", path: "/", size: "desktop", act: heroSettled },
  { name: "header-desktop", path: "/", size: "desktop", clip: "header", keepHeader: true, act: heroSettled },
  { name: "footer-phone", path: "/", size: "phone", clip: "footer", act: footer },
];

export const MAX_SHOTS = 6;

/** Waits until every wordmark candidate on /dev/fonts has been measured (fonts loaded). */
async function wordmarksMeasured(page: Page) {
  await page.locator("[data-wordmark-candidates='measured']").waitFor({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
}

/**
 * Development-only sets (`npm run shots -- <name>`, served by next dev).
 * fonts-wordmark (Phase 7b step 5): the whole "Wordmark candidates" section of
 * /dev/fonts, once at 1440 and once at 390.
 */
export const DEV_SHOT_SETS: Record<string, readonly Shot[]> = {
  "fonts-wordmark": [
    { name: "fonts-wordmark", path: "/dev/fonts", size: "desktop", clip: "[data-wordmark-candidates]", act: wordmarksMeasured },
    { name: "fonts-wordmark", path: "/dev/fonts", size: "phone", clip: "[data-wordmark-candidates]", act: wordmarksMeasured },
  ],
};
