import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { collections } from "../../src/data/collections";
import { FAVOURITES_STORAGE_KEY } from "../../src/lib/favourites-store";
import { horizontalOverflow, readCls, startCls, waitForAnimations, watchConsole, widths } from "./helpers";

/** Phase 6b: favourites (hearts, header link and badge, /favourites). Area: `npm run test:area -- favourites`. */

function stored(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), FAVOURITES_STORAGE_KEY);
}

async function seed(page: Page, value: unknown) {
  await page.addInitScript(
    ([key, json]) => {
      if (!sessionStorage.getItem("__seeded")) {
        localStorage.setItem(key, json);
        sessionStorage.setItem("__seeded", "1");
      }
    },
    [FAVOURITES_STORAGE_KEY, JSON.stringify(value)] as const,
  );
}

const headerLink = (page: Page) => page.locator("header").getByRole("link", { name: /^Favourites/ });

test.describe("favourites", () => {
  test("a card heart saves the product with the colour showing, announces it, and the badge counts it", { tag: "@smoke" }, async ({ page }) => {
    const errors = watchConsole(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    const card = page.locator("article", { has: page.locator("#card-calder") });
    await card.getByRole("button", { name: "Espresso" }).click();
    const heart = card.getByRole("button", { name: "Save Calder to favourites" });
    await heart.click();
    await expect(heart).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-favourites-status]")).toHaveText("Added to favourites");
    expect(await stored(page)).toEqual([{ handle: "calder", colour: "espresso" }]);
    await expect(headerLink(page)).toHaveAccessibleName("Favourites, 1 saved");
    await expect(headerLink(page).locator("[data-favourites-badge]")).toHaveText("1");

    // Persists across a reload and shows on the product page too.
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("article", { has: page.locator("#card-calder") }).getByRole("button", { name: "Save Calder to favourites" })).toHaveAttribute("aria-pressed", "true");
    await page.goto("/products/calder", { waitUntil: "networkidle" });
    const pageHeart = page.locator("[data-favourite-button='calder']").first();
    await expect(pageHeart).toHaveAttribute("aria-pressed", "true");
    await expect(pageHeart).toHaveText("Saved: Calder");
    await pageHeart.click();
    await expect(pageHeart).toHaveAttribute("aria-pressed", "false");
    await expect(pageHeart).toHaveText("Save to favourites: Calder");
    await expect(page.locator("[data-favourites-status]")).toHaveText("Removed from favourites");
    expect(await stored(page)).toEqual([]);
    await expect(headerLink(page)).toHaveAccessibleName("Favourites, 0 saved");
    expect(errors).toEqual([]);
  });

  test("the product page heart saves the selected colour", async ({ page }) => {
    await page.goto("/products/ashby?colour=sand", { waitUntil: "networkidle" });
    const heart = page.locator("[data-favourite-button='ashby']").first();
    await expect(heart).toHaveText("Save to favourites: Ashby");
    await heart.click();
    await expect(heart).toHaveAttribute("aria-pressed", "true");
    await expect(heart).toHaveText("Saved: Ashby");
    await expect(page.locator("[data-favourites-status]")).toHaveText("Added to favourites");
    expect(await stored(page)).toEqual([{ handle: "ashby", colour: "sand" }]);
  });

  test("the heart pops on a press only, never on load", async ({ page }) => {
    await seed(page, [{ handle: "ashby", colour: "stone" }]);
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    const heart = page.locator("[data-favourite-button='ashby']");
    await expect(heart).toHaveAttribute("aria-pressed", "true");
    expect(await heart.locator("svg").evaluate((el) => el.hasAttribute("data-pop"))).toBe(false);
    await page.locator("[data-favourite-button='calder']").click();
    const names = await page.locator("[data-favourite-button='calder'] svg").evaluate((el) =>
      el.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName),
    );
    expect(names.some((name) => name.includes("heart-pop"))).toBe(true);
  });

  test("/favourites lists saved shoes in their colour, each linking to its page; removing plays an exit", { tag: "@smoke" }, async ({ page }) => {
    await seed(page, [
      { handle: "merrow", colour: "sand" },
      { handle: "tobin", colour: "stone" },
    ]);
    const response = await page.goto("/favourites", { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle("Favourites | Halden");
    const items = page.locator("[data-favourite]");
    await expect(items).toHaveCount(2);
    await expect(items.nth(0).getByRole("link", { name: "Merrow" })).toHaveAttribute("href", "/products/merrow");
    await expect(items.nth(0).locator("[data-swatch='sand']")).toHaveAttribute("aria-pressed", "true");
    await expect(items.nth(1).locator("[data-swatch='stone']")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-favourites-grid]").getByRole("button", { name: /add to bag/i })).toHaveCount(0);

    await items.nth(0).getByRole("button", { name: "Save Merrow to favourites" }).click();
    await expect(page.locator("[data-favourite='merrow'][data-leaving]")).toHaveCount(1);
    await expect(page.locator("[data-favourite='merrow']")).toHaveCount(0);
    await expect(items).toHaveCount(1);
    expect(await stored(page)).toEqual([{ handle: "tobin", colour: "stone" }]);
    // Focus stays on the list.
    await expect(page.locator("[data-favourite-button='tobin']")).toBeFocused();
  });

  test("empty state links to the collections", async ({ page }) => {
    await page.goto("/favourites", { waitUntil: "networkidle" });
    const empty = page.locator("[data-favourites-empty]");
    await expect(empty).toContainText("No favourites yet.");
    for (const collection of collections) {
      await expect(empty.getByRole("link", { name: collection.title })).toHaveAttribute("href", `/collections/${collection.handle}`);
    }
  });

  test("unknown stored products are dropped silently; Phase 1 plain handles still load", async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page, ["ashby", { handle: "halden", colour: "sand" }, { handle: "quay", colour: "purple" }]);
    await page.goto("/favourites", { waitUntil: "networkidle" });
    await expect(page.locator("[data-favourite]")).toHaveCount(2);
    await expect(page.locator("[data-favourite='ashby']")).toHaveCount(1);
    await expect(page.locator("[data-favourite='quay']")).toHaveCount(1);
    expect(await stored(page)).toEqual([
      { handle: "ashby", colour: "stone" },
      { handle: "quay", colour: "stone" },
    ]);
    expect(errors).toEqual([]);
  });

  test("the phone menu has a Favourites link with the count", async ({ page }) => {
    await seed(page, [{ handle: "ellis", colour: "sand" }]);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    const link = page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Favourites, 1 saved" });
    await expect(link).toHaveAttribute("href", "/favourites");
    await link.click();
    await expect(page).toHaveURL(/\/favourites$/);
    await expect(page.locator("[data-favourite]")).toHaveCount(1);
  });

  test("layout shift on /favourites with saved shoes is 0 at 390", async ({ page }) => {
    await seed(page, [{ handle: "ashby", colour: "stone" }, { handle: "soren", colour: "sand" }]);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/favourites", { waitUntil: "networkidle" });
    await startCls(page);
    await waitForAnimations(page);
    expect(await readCls(page)).toBe(0);
  });

  for (const width of [390, 1440]) {
    test(`axe finds 0 violations on /favourites at ${width}`, async ({ page }) => {
      await seed(page, [{ handle: "ashby", colour: "stone" }, { handle: "marlo", colour: "espresso" }]);
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/favourites", { waitUntil: "networkidle" });
      await expect(page.locator("[data-favourite]")).toHaveCount(2);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    });
  }

  test("no horizontal overflow on /favourites at 320, 390, 768 and 1440", async ({ page }) => {
    await seed(page, [{ handle: "ashby", colour: "stone" }, { handle: "quay", colour: "espresso" }, { handle: "tobin", colour: "sand" }]);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/favourites", { waitUntil: "networkidle" });
      await expect(page.locator("[data-favourite]")).toHaveCount(3);
      expect(await horizontalOverflow(page), `${width}`).toBeLessThanOrEqual(0);
    }
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("no pop, and a removed card leaves at once", async ({ page }) => {
      await seed(page, [{ handle: "ashby", colour: "stone" }, { handle: "calder", colour: "sand" }]);
      await page.goto("/favourites", { waitUntil: "networkidle" });
      await page.locator("[data-favourite-button='ashby']").click();
      await expect(page.locator("[data-favourite]")).toHaveCount(1);
      expect(await page.locator("[data-favourite][data-leaving]").count()).toBe(0);
      expect(await page.locator("[data-favourite-button] svg[data-pop]").count()).toBe(0);
    });
  });

  test.describe("JavaScript disabled", () => {
    test.use({ javaScriptEnabled: false });
    test("/favourites says it needs JavaScript", async ({ page }) => {
      await page.goto("/favourites");
      await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Favourites");
      // Playwright text queries skip <noscript>, so the paragraph is found by CSS (as in cart.spec.ts).
      const message = page.locator("main noscript p");
      await expect(message).toBeVisible();
      await expect(message).toContainText("Favourites are kept in this browser and need JavaScript to show.");
    });
  });
});
