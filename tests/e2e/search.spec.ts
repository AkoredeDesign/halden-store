import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { collections } from "../../src/data/collections";
import { products } from "../../src/data/products";
import { CONCEPT_NOTICE } from "../../src/data/store";
import { SEARCH_INDEX_URL } from "../../src/lib/search-data";
import { RECENT_SEARCHES_KEY } from "../../src/lib/search-ui";
import { horizontalOverflow, waitForAnimations, watchConsole, widths } from "./helpers";

/** Phase 6b: the search overlay and the /search page. Area: `npm run test:area -- search`. */
const OVERLAY = "[data-search-overlay]";

function dialog(page: Page) {
  return page.getByRole("dialog", { name: "Search the shoes" });
}

async function openFromHeader(page: Page) {
  await page.getByRole("link", { name: "Search", exact: true }).click();
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Search the shoes" })).toBeFocused();
}

test.describe("search overlay", () => {
  test("the index is not in the page HTML; it loads once, on first need", async ({ page, request }) => {
    const html = await (await request.get("/cart")).text();
    expect(html).not.toContain(products[0]!.description);
    const loads: string[] = [];
    page.on("request", (req) => {
      if (new URL(req.url()).pathname === SEARCH_INDEX_URL) loads.push(req.url());
    });
    await page.goto("/cart");
    await expect(page.locator("[data-cart-badge]")).toHaveText("0");
    expect(loads).toHaveLength(0);
    await openFromHeader(page);
    await expect(page.locator(OVERLAY)).toHaveAttribute("data-search-index", "ready");
    await expect(page.getByRole("listbox").getByRole("option")).toHaveCount(4);
    await page.keyboard.press("Escape");
    await openFromHeader(page);
    await expect(page.getByRole("listbox").getByRole("option")).toHaveCount(4);
    expect(loads).toHaveLength(1);
  });

  test("opens from the header, searches as you type, arrow keys and Enter open a product", { tag: "@smoke" }, async ({ page }) => {
    const errors = watchConsole(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await openFromHeader(page);
    const input = page.getByRole("combobox", { name: "Search the shoes" });
    await expect(dialog(page)).toHaveAttribute("aria-modal", "true");
    // Empty query: collections and four products to start with.
    for (const collection of collections) await expect(dialog(page).getByRole("link", { name: collection.title, exact: true })).toBeVisible();
    await expect(page.getByRole("listbox").getByRole("option")).toHaveCount(4);
    // Scroll lock.
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");

    await input.fill("loafer");
    const options = page.getByRole("listbox").getByRole("option");
    await expect(options.first()).toContainText("Ellis");
    await expect(options).toHaveCount(3);
    await expect(page.locator("[data-search-match]").first()).toBeVisible();
    await expect(input).not.toHaveAttribute("aria-activedescendant");
    await input.press("ArrowDown");
    await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
    await input.press("ArrowDown");
    await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
    const activeId = await options.nth(1).getAttribute("id");
    await expect(input).toHaveAttribute("aria-activedescendant", activeId!);
    await input.press("ArrowUp");
    await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
    await input.press("Enter");
    await expect(page).toHaveURL(/\/products\/ellis$/);
    await expect(dialog(page)).toBeHidden();
    expect(errors).toEqual([]);
  });

  test("names rank first: 'ash' finds Ashby before anything else", async ({ page }) => {
    await page.goto("/");
    await openFromHeader(page);
    await page.getByRole("combobox").fill("ash");
    await expect(page.getByRole("option").first()).toContainText("Ashby");
  });

  test("Enter without a highlight goes to /search?q=", async ({ page }) => {
    await page.goto("/");
    await openFromHeader(page);
    await page.getByRole("combobox").fill("cork");
    await expect(page.getByRole("option").first()).toBeVisible();
    await page.getByRole("combobox").press("Enter");
    await expect(page).toHaveURL(/\/search\?q=cork$/);
    await expect(page.locator("[data-search-grid] article")).toHaveCount(2);
  });

  test("Escape closes, focus returns to the opener; Tab stays inside", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await openFromHeader(page);
    for (let i = 0; i < 15; i += 1) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest("[role=dialog]")))).toBe(true);
    }
    await page.keyboard.press("Shift+Tab");
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest("[role=dialog]")))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByRole("link", { name: "Search", exact: true })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  });

  test("the close button closes it", async ({ page }) => {
    await page.goto("/");
    await openFromHeader(page);
    await page.getByRole("button", { name: "Close search" }).click();
    await expect(dialog(page)).toBeHidden();
  });

  test('"/" opens search, but not while typing in a field', { tag: "@smoke" }, async ({ page }) => {
    await page.goto("/contact", { waitUntil: "networkidle" });
    await page.locator("body").press("/");
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
    const name = page.locator("[data-contact-form]").getByLabel("Name");
    await name.fill("");
    await name.press("/");
    await expect(dialog(page)).toBeHidden();
    await expect(name).toHaveValue("/");
  });

  test("no results: a calm message and the collections", async ({ page }) => {
    await page.goto("/");
    await openFromHeader(page);
    await page.getByRole("combobox").fill("velvet");
    await expect(dialog(page).locator("[data-search-empty]")).toContainText("No shoes match “velvet”.");
    for (const collection of collections) await expect(dialog(page).getByRole("link", { name: collection.title, exact: true })).toBeVisible();
    await expect(page.getByRole("option")).toHaveCount(0);
  });

  test("recent searches: sessionStorage only, at most 5, newest first, cleared by Clear", async ({ page }) => {
    await page.goto("/");
    const before = await page.evaluate(() => ({ ...localStorage }));
    for (const term of ["sand", "cork", "gum", "white", "loafer", "stone"]) {
      await openFromHeader(page);
      await page.getByRole("combobox").fill(term);
      await expect(page.getByRole("option").first()).toBeVisible();
      await page.getByRole("combobox").press("Enter");
      await expect(page).toHaveURL(new RegExp(`/search\\?q=${term}$`));
    }
    const stored = await page.evaluate((key) => JSON.parse(sessionStorage.getItem(key) ?? "[]"), RECENT_SEARCHES_KEY);
    expect(stored).toEqual(["stone", "loafer", "white", "gum", "cork"]);
    expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(before);
    await openFromHeader(page);
    const recent = page.locator("[data-recent-searches] button");
    await expect(recent).toHaveText(["stone", "loafer", "white", "gum", "cork"]);
    await recent.nth(1).click();
    await expect(page.getByRole("combobox")).toHaveValue("loafer");
    await page.getByRole("combobox").fill("");
    await dialog(page).getByRole("button", { name: "Clear" }).click();
    await expect(page.locator("[data-recent-searches]")).toHaveCount(0);
    expect(await page.evaluate((key) => sessionStorage.getItem(key), RECENT_SEARCHES_KEY)).toBeNull();
  });

  for (const width of [390, 1440]) {
    test(`axe finds 0 violations with the overlay open at ${width}`, { tag: width === 390 ? "@smoke" : [] }, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/", { waitUntil: "networkidle" });
      await openFromHeader(page);
      await page.getByRole("combobox").fill("sand");
      await expect(page.getByRole("option").first()).toBeVisible();
      await waitForAnimations(page);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    });
  }

  test("full screen on phones, a centred panel up to 720 px on desktop", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await openFromHeader(page);
    await waitForAnimations(page);
    let box = (await dialog(page).boundingBox())!;
    expect(Math.round(box.width)).toBe(390);
    expect(Math.round(box.height)).toBe(844);
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1440, height: 900 });
    await openFromHeader(page);
    await waitForAnimations(page);
    box = (await dialog(page).boundingBox())!;
    expect(box.width).toBeLessThanOrEqual(720);
    expect(Math.abs(box.x + box.width / 2 - 720)).toBeLessThanOrEqual(1);
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("the overlay fades only: the panel never moves and results do not stagger", async ({ page }) => {
      await page.goto("/");
      await page.getByRole("link", { name: "Search", exact: true }).click();
      const transform = await page.locator(`${OVERLAY} [role=dialog]`).evaluate((el) => getComputedStyle(el).transform);
      expect(transform).toBe("none");
      await page.getByRole("combobox").fill("sand");
      await expect(page.getByRole("option").first()).toBeVisible();
      const names = await page.getByRole("option").first().evaluate((el) => el.getAnimations().length);
      expect(names).toBe(0);
    });
  });
});

test.describe("/search page", () => {
  test("server-rendered results for ?q=, with the title, noindex and the concept notice", { tag: "@smoke" }, async ({ page, request }) => {
    const response = await request.get("/search?q=gum");
    expect(response.status()).toBe(200);
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    const html = await response.text();
    expect(html).toContain("<title>Search | Halden</title>");
    expect(html).toContain('data-search-grid=""');
    expect(html).toContain(CONCEPT_NOTICE);
    expect(html).not.toContain("application/ld+json");

    await page.goto("/search?q=gum");
    const cards = page.locator("[data-search-grid] article");
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toContainText("Ashby");
    await expect(page.getByRole("searchbox", { name: "Search the shoes" })).toHaveValue("gum");
    expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
  });

  test("no results and empty query states", async ({ page }) => {
    await page.goto("/search?q=velvet");
    await expect(page.locator("[data-search-count]")).toHaveText("No shoes match “velvet”.");
    await expect(page.locator("[data-search-empty]").getByRole("link", { name: "Shop all shoes" })).toHaveAttribute("href", "/collections/all");
    await page.goto("/search");
    await expect(page.locator("[data-search-count]")).toHaveCount(0);
    await expect(page.locator("[data-search-empty]")).toContainText("Type a word above");
  });

  for (const width of [390, 1440]) {
    test(`axe finds 0 violations at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/search?q=sand", { waitUntil: "networkidle" });
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    });
  }

  test("no horizontal overflow at 320, 390, 768 and 1440", async ({ page }) => {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/search?q=suede", { waitUntil: "networkidle" });
      expect(await horizontalOverflow(page), `${width}`).toBeLessThanOrEqual(0);
    }
  });

  test.describe("JavaScript disabled", () => {
    test.use({ javaScriptEnabled: false });
    test("the form submits and the results show; the header search is a link to /search", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByRole("link", { name: "Search", exact: true })).toHaveAttribute("href", "/search");
      await page.goto("/search");
      await page.getByRole("searchbox", { name: "Search the shoes" }).fill("espresso");
      await page.getByRole("button", { name: "Search", exact: true }).click();
      await expect(page).toHaveURL(/\/search\?q=espresso$/);
      await expect(page.locator("[data-search-grid] article").first()).toBeVisible();
    });
  });
});
