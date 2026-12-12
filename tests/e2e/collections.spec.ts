import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { collections } from "../../src/data/collections";
import { products } from "../../src/data/products";
import type { ColourHandle, Product } from "../../src/types";
import {
  clsLimit,
  clsSizes,
  horizontalOverflow,
  mode,
  readCls,
  readShifts,
  scrollThrough,
  startCls,
  watchConsole,
  widths,
} from "./helpers";

const SHOTS = "docs/screenshots/phase-2";
const MOTION_SELECTOR = "[data-motion-reveal], [data-motion-layer]";

/** Every collection page and the products it lists, in Featured order, from the typed data. */
const pages = [
  ...collections.map((c) => ({
    handle: c.handle,
    title: c.title,
    products: c.productHandles.map((h) => products.find((p) => p.handle === h)!),
  })),
  { handle: "all", title: "All shoes", products: [...products] },
];
const pageFor = (handle: string) => pages.find((p) => p.handle === handle)!;
const price = (p: Product) => Number.parseFloat(p.price.amount);
const titles = (list: readonly Product[]) => list.map((p) => p.title);
const hasColour = (colour: ColourHandle) => (p: Product) => p.colours.some((c) => c.handle === colour);
/** The size rule: a variant in this size is for sale, in one of these colours if given (sample stock). */
const forSale = (size: string, colours?: readonly ColourHandle[]) => (p: Product) =>
  p.variants.some((v) => v.size === size && v.availableForSale && (!colours || colours.includes(v.colour)));

function cardTitles(page: Page) {
  return page.locator("[data-collection-grid] article h3");
}

function shoes(count: number) {
  return `${count} ${count === 1 ? "shoe" : "shoes"}`;
}

/** Status line under the toolbar ("3 shoes"). */
function countLine(page: Page) {
  return page.locator("main p", { hasText: /^\d+ shoes?$/ }).last();
}

async function waitForGrid(page: Page) {
  await page.waitForFunction(() => document.querySelectorAll("[data-collection-grid] [data-grid-cell]").length > 0);
}

/** The inline filter option at desktop widths (fieldset legend = group name). */
function inlineOption(page: Page, group: "Colour" | "Size (EU)" | "Price", name: string) {
  return page.getByRole("group", { name: group, exact: true }).getByRole("button", { name, exact: true });
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}

test.describe("collection pages", () => {
  for (const target of pages) {
    test(`/collections/${target.handle}: 200, metadata, noindex, every product, no console errors`, async ({ page }) => {
      const errors = watchConsole(page);
      const response = await page.goto(`/collections/${target.handle}`, { waitUntil: "networkidle" });
      expect(response?.status()).toBe(200);
      expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
      await expect(page).toHaveTitle(`${target.title} | Halden`);
      expect(await page.locator('meta[name="description"]').getAttribute("content")).toBeTruthy();
      expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
      await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(target.title);
      const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
      await expect(crumbs.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
      await expect(crumbs.locator('[aria-current="page"]')).toHaveText(target.title);
      await expect(cardTitles(page)).toHaveText(titles(target.products));
      await expect(countLine(page)).toHaveText(shoes(target.products.length));
      await scrollThrough(page);
      expect(errors).toEqual([]);
    });
  }

  test("unknown handle returns a real 404", async ({ request }) => {
    for (const path of ["/collections/boots", "/collections/sale", "/collections/ALL"]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });

  test("Shop all is the first nav link, in the phone menu, and the New arrivals link", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    const first = page.getByRole("navigation", { name: "Main" }).getByRole("link").first();
    await expect(first).toHaveText("Shop all");
    await expect(first).toHaveAttribute("href", "/collections/all");
    await expect(page.locator("#new-arrivals").getByRole("link", { name: "Shop all" })).toHaveAttribute("href", "/collections/all");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    const menuFirst = page.getByRole("dialog", { name: "Menu" }).getByRole("navigation").getByRole("link").first();
    await expect(menuFirst).toHaveText("Shop all");
  });
});

test.describe("filters and sort (desktop toolbar)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("Espresso in Loafer returns exactly the products with that colour; counts and chips match", async ({ page }) => {
    const loafer = pageFor("loafer");
    await page.goto("/collections/loafer", { waitUntil: "networkidle" });
    await inlineOption(page, "Colour", "Espresso").click();
    const expected = loafer.products.filter(hasColour("espresso"));
    await expect(cardTitles(page)).toHaveText(titles(expected));
    await expect(countLine(page)).toHaveText(shoes(expected.length));
    await expect(page.getByRole("button", { name: "Remove filter: Espresso" })).toBeVisible();
    await expect(page).toHaveURL(/\/collections\/loafer\?colour=espresso$/);
    // Cards show the filtered colour's image.
    for (const src of await page.locator('[data-collection-grid] img[data-active="true"]').evaluateAll((els) => els.map((el) => el.getAttribute("src") ?? ""))) {
      expect(src).toContain("espresso");
    }
  });

  for (const { handle, colour } of [
    { handle: "court", colour: "stone" },
    { handle: "court", colour: "espresso" },
    { handle: "cork", colour: "stone" },
    { handle: "all", colour: "sand" },
    { handle: "all", colour: "espresso" },
  ] as const) {
    test(`colour ${colour} in ${handle} matches the data`, async ({ page }) => {
      await page.goto(`/collections/${handle}?colour=${colour}`, { waitUntil: "networkidle" });
      const expected = pageFor(handle).products.filter(hasColour(colour));
      await expect(cardTitles(page)).toHaveText(titles(expected));
      await expect(countLine(page)).toHaveText(shoes(expected.length));
    });
  }

  test("colour options come from the collection's products only", async ({ page }) => {
    for (const target of pages) {
      await page.goto(`/collections/${target.handle}`, { waitUntil: "networkidle" });
      const inData = ["Stone", "Sand", "Espresso"].filter((name) => target.products.some((p) => p.colours.some((c) => c.name === name)));
      await expect(page.getByRole("group", { name: "Colour", exact: true }).getByRole("button")).toHaveText(inData);
    }
  });

  test("price bands, size and a combination; OR within a group, AND across groups", async ({ page }) => {
    const all = pageFor("all").products;
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    await expect(page.getByRole("group", { name: "Price", exact: true }).getByRole("button")).toHaveText([
      "Under $120",
      "$120 to $179",
      "$180 and over",
    ]);
    await inlineOption(page, "Price", "Under $120").click();
    await expect(cardTitles(page)).toHaveText(titles(all.filter((p) => price(p) < 120)));
    await inlineOption(page, "Price", "$180 and over").click();
    await expect(cardTitles(page)).toHaveText(titles(all.filter((p) => price(p) < 120 || price(p) >= 180)));
    await inlineOption(page, "Colour", "Stone").click();
    await expect(cardTitles(page)).toHaveText(
      titles(all.filter((p) => (price(p) < 120 || price(p) >= 180) && hasColour("stone")(p))),
    );
    await inlineOption(page, "Size (EU)", "42").click();
    // Size under a colour filter: EU 42 for sale in Stone (sample stock).
    await expect(cardTitles(page)).toHaveText(
      titles(
        all.filter((p) => (price(p) < 120 || price(p) >= 180) && hasColour("stone")(p) && forSale("42", ["stone"])(p)),
      ),
    );
    await expect(page).toHaveURL(/colour=stone&size=42&price=under-120,180-plus$/);
    await page.getByRole("button", { name: "Clear all", exact: true }).click();
    await expect(cardTitles(page)).toHaveText(titles(all));
    await expect(page).toHaveURL(/\/collections\/all$/);
  });

  test("size filter follows sample stock: any colour, then only the selected colour", async ({ page }) => {
    const all = pageFor("all").products;
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    // EU 46 alone: products with a 46 for sale in any colour (narrower than all).
    const any46 = all.filter(forSale("46"));
    expect(any46.length).toBeLessThan(all.length);
    await inlineOption(page, "Size (EU)", "46").click();
    await expect(cardTitles(page)).toHaveText(titles(any46));
    await expect(countLine(page)).toHaveText(shoes(any46.length));
    // EU 46 in Sand: a 46 for sale in Sand (narrower again).
    const sand46 = all.filter((p) => hasColour("sand")(p) && forSale("46", ["sand"])(p));
    expect(sand46.length).toBeLessThan(any46.filter(hasColour("sand")).length);
    await inlineOption(page, "Colour", "Sand").click();
    await expect(cardTitles(page)).toHaveText(titles(sand46));
    // EU 40 or 46 (OR within the group), in Sand.
    await inlineOption(page, "Size (EU)", "40").click();
    await expect(cardTitles(page)).toHaveText(
      titles(all.filter((p) => hasColour("sand")(p) && (forSale("46", ["sand"])(p) || forSale("40", ["sand"])(p)))),
    );
    await expect(page).toHaveURL(/colour=sand&size=46,40$/);
  });

  test("the live region announces the count after each change", async ({ page }) => {
    await page.goto("/collections/court", { waitUntil: "networkidle" });
    const status = page.getByRole("status");
    await expect(status).toHaveText("");
    await inlineOption(page, "Colour", "Stone").click();
    const expected = pageFor("court").products.filter(hasColour("stone")).length;
    await expect(status).toHaveText(`${shoes(expected)} shown`);
  });

  const sorts: { id: string; label: string; order: (list: Product[]) => Product[] }[] = [
    { id: "featured", label: "Featured", order: (l) => l },
    { id: "price-asc", label: "Price, low to high", order: (l) => [...l].sort((a, b) => price(a) - price(b)) },
    { id: "price-desc", label: "Price, high to low", order: (l) => [...l].sort((a, b) => price(b) - price(a)) },
    {
      id: "newest",
      label: "Newest",
      order: (l) => [...l].sort((a, b) => Number(b.tags.includes("New")) - Number(a.tags.includes("New"))),
    },
    { id: "name", label: "Name, A to Z", order: (l) => [...l].sort((a, b) => a.title.localeCompare(b.title, "en")) },
  ];

  for (const sort of sorts) {
    test(`sort: ${sort.label} (stable, ties keep Featured order)`, async ({ page }) => {
      await page.goto("/collections/all", { waitUntil: "networkidle" });
      await page.getByLabel("Sort by").selectOption(sort.id === "featured" ? "name" : sort.id);
      if (sort.id === "featured") await page.getByLabel("Sort by").selectOption("featured");
      await expect(cardTitles(page)).toHaveText(titles(sort.order([...products])));
      if (sort.id === "featured") await expect(page).toHaveURL(/\/collections\/all$/);
      else await expect(page).toHaveURL(new RegExp(`sort=${sort.id}$`));
    });
  }

  test("URL state restores on reload, and a shared URL opens the same view", async ({ page }) => {
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    await inlineOption(page, "Colour", "Espresso").click();
    await inlineOption(page, "Price", "$180 and over").click();
    await page.getByLabel("Sort by").selectOption("price-asc");
    const url = page.url();
    const expected = titles(
      products.filter((p) => hasColour("espresso")(p) && price(p) >= 180).sort((a, b) => price(a) - price(b)),
    );
    await expect(cardTitles(page)).toHaveText(expected);
    const scrollBefore = await page.evaluate(() => window.scrollY);
    await page.reload({ waitUntil: "networkidle" });
    await expect(cardTitles(page)).toHaveText(expected);
    await expect(inlineOption(page, "Colour", "Espresso")).toHaveAttribute("aria-pressed", "true");
    await expect(inlineOption(page, "Price", "$180 and over")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByLabel("Sort by")).toHaveValue("price-asc");
    expect(page.url()).toBe(url);
    expect(scrollBefore).toBeGreaterThanOrEqual(0);
    // A fresh tab with the same URL.
    const other = await page.context().newPage();
    await other.goto(url, { waitUntil: "networkidle" });
    await expect(cardTitles(other)).toHaveText(expected);
    await other.close();
  });

  test("filtering replaces history (no new entry), does not scroll and makes no page request", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.goto("/collections/court", { waitUntil: "networkidle" });
    const historyLength = await page.evaluate(() => history.length);
    await page.evaluate(() => window.scrollTo(0, 300));
    // Let link prefetches from the scroll settle; then only requests for this page count.
    await page.waitForTimeout(800);
    const requests: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname === "/collections/court") requests.push(r.url());
    });
    await inlineOption(page, "Colour", "Sand").click();
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => history.length)).toBe(historyLength);
    expect(await page.evaluate(() => window.scrollY)).toBe(300);
    expect(requests).toEqual([]);
    await page.goBack({ waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/$/);
  });

  test("unknown or invalid query values are ignored and removed from the address", async ({ page }) => {
    await page.goto("/collections/court?colour=purple,stone&size=99&sort=cheapest&utm=x", { waitUntil: "networkidle" });
    await expect(cardTitles(page)).toHaveText(titles(pageFor("court").products.filter(hasColour("stone"))));
    await expect(page).toHaveURL(/\/collections\/court\?colour=stone&utm=x$/);
  });

  test("empty state: calm message and a working Clear all filters", async ({ page }) => {
    // Court has no stone shoe under $120 in the data.
    expect(pageFor("court").products.filter((p) => hasColour("stone")(p) && price(p) < 120)).toEqual([]);
    await page.goto("/collections/court?colour=stone&price=under-120", { waitUntil: "networkidle" });
    await expect(page.getByText("No shoes match these filters.")).toBeVisible();
    await expect(countLine(page)).toHaveText("0 shoes");
    await page.getByRole("button", { name: "Clear all filters" }).click();
    await expect(cardTitles(page)).toHaveText(titles(pageFor("court").products));
  });
});

test.describe("filter sheet (phones)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens as a modal: focus trap, Escape, scroll lock, focus returns, 44 px targets", async ({ page }) => {
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    const button = page.getByRole("button", { name: /^Filter/ });
    await expect(page.getByRole("group", { name: "Colour", exact: true })).toBeHidden();
    await button.click();
    const sheet = page.getByRole("dialog", { name: "Filter" });
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveAttribute("aria-modal", "true");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: "Close filters" })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");
    for (let i = 0; i < 20; i += 1) {
      await page.keyboard.press("Tab");
      expect(await sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press("Shift+Tab");
    expect(await sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    for (const height of await sheet.locator("button").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) {
      expect(height).toBeGreaterThanOrEqual(44);
    }
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  });

  test("choices are a draft until Show N shoes; Clear all; the button shows the active count", async ({ page }) => {
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /^Filter/ }).click();
    const sheet = page.getByRole("dialog", { name: "Filter" });
    await sheet.getByRole("button", { name: "Espresso", exact: true }).click();
    const espresso = products.filter(hasColour("espresso"));
    await expect(sheet.getByRole("button", { name: `Show ${shoes(espresso.length)}` })).toBeVisible();
    // Closing without applying keeps the old view.
    await page.getByRole("button", { name: "Close filters" }).click();
    await expect(cardTitles(page)).toHaveText(titles(products));
    // Apply.
    await page.getByRole("button", { name: /^Filter/ }).click();
    await sheet.getByRole("button", { name: "Espresso", exact: true }).click();
    await sheet.getByRole("button", { name: "Under $120", exact: true }).click();
    const both = espresso.filter((p) => price(p) < 120);
    await sheet.getByRole("button", { name: `Show ${shoes(both.length)}` }).click();
    await expect(sheet).toBeHidden();
    await expect(cardTitles(page)).toHaveText(titles(both));
    await expect(page.getByRole("button", { name: "Filter, 2 active" })).toBeFocused();
    await expect(page.getByRole("button", { name: "Remove filter: Espresso" })).toBeVisible();
    // Clear all inside the sheet.
    await page.getByRole("button", { name: /^Filter/ }).click();
    await sheet.getByRole("button", { name: "Clear all" }).click();
    await sheet.getByRole("button", { name: `Show ${shoes(products.length)}` }).click();
    await expect(cardTitles(page)).toHaveText(titles(products));
  });

  test("removing a chip updates the grid", async ({ page }) => {
    await page.goto("/collections/court?colour=espresso", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Remove filter: Espresso" }).click();
    await expect(cardTitles(page)).toHaveText(titles(pageFor("court").products));
  });
});

test.describe("accessibility and layout", () => {
  for (const handle of ["court", "all"]) {
    for (const width of [390, 1440]) {
      test(`axe finds 0 violations on /collections/${handle} at ${width} (after every reveal)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/collections/${handle}`, { waitUntil: "networkidle" });
        await scrollThrough(page);
        expect(await axe(page)).toEqual([]);
      });
    }

    test(`axe finds 0 violations on /collections/${handle} with the filter sheet open`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/collections/${handle}`, { waitUntil: "networkidle" });
      await page.getByRole("button", { name: /^Filter/ }).click();
      await page.getByRole("dialog", { name: "Filter" }).getByRole("button", { name: "Sand", exact: true }).click();
      await page.waitForTimeout(500);
      expect(await axe(page)).toEqual([]);
    });

    test(`axe finds 0 violations on /collections/${handle} with chips and the empty state`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`/collections/${handle}?colour=stone&price=under-120`, { waitUntil: "networkidle" });
      await page.waitForTimeout(400);
      expect(await axe(page)).toEqual([]);
    });
  }

  for (const width of widths) {
    test(`no horizontal overflow at ${width}: load, scroll, and right after filtering`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/collections/all", { waitUntil: "networkidle" });
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      let worst = 0;
      await scrollThrough(page, async () => {
        worst = Math.max(worst, await horizontalOverflow(page));
      });
      expect(worst).toBeLessThanOrEqual(0);
      if (width >= 1024) {
        await inlineOption(page, "Colour", "Espresso").click();
      } else {
        await page.getByRole("button", { name: /^Filter/ }).click();
        await page.getByRole("dialog", { name: "Filter" }).getByRole("button", { name: "Espresso", exact: true }).click();
        await page.getByRole("button", { name: /^Show / }).click();
      }
      for (let i = 0; i < 6; i += 1) {
        worst = Math.max(worst, await horizontalOverflow(page));
        await page.waitForTimeout(60);
      }
      await page.getByLabel("Sort by").selectOption("price-desc");
      worst = Math.max(worst, await horizontalOverflow(page));
      expect(worst).toBeLessThanOrEqual(0);
    });
  }

  for (const handle of ["court", "all"]) {
    for (const size of clsSizes) {
      const limit = clsLimit(size.width);
      test(`layout shift on /collections/${handle} ${limit.exact ? "is 0" : `is under ${limit.max}`} at ${size.width} (load and full scroll)`, async ({ page }) => {
        await page.setViewportSize(size);
        await page.goto(`/collections/${handle}`, { waitUntil: "networkidle" });
        await startCls(page);
        await page.evaluate(() => document.fonts.ready);
        await scrollThrough(page);
        const cls = await readCls(page);
        if (limit.exact) expect(cls).toBe(0);
        else expect(cls).toBeLessThan(limit.max);
      });
    }
  }

  test("filtering adds no layout shift outside the input window", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    await startCls(page);
    await page.evaluate(() => window.scrollTo(0, 500));
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: /^Filter/ }).click();
    await page.getByRole("dialog", { name: "Filter" }).getByRole("button", { name: "Stone", exact: true }).click();
    await page.getByRole("button", { name: /^Show / }).click();
    await page.waitForTimeout(1200);
    expect(await readCls(page), await readShifts(page)).toBe(0);
  });
});

test.describe("filtered and sorted URLs on load", () => {
  /**
   * Records, before each paint, the titles of the cards that are actually
   * painted (grid not held hidden, card not at opacity 0 before its reveal).
   */
  async function recordViews(page: Page) {
    await page.addInitScript(() => {
      const w = window as unknown as { __views: string[] };
      w.__views = [];
      const tick = () => {
        const grid = document.querySelector("[data-collection-grid]");
        if (grid && getComputedStyle(grid).visibility === "visible") {
          const shown = Array.from(grid.querySelectorAll<HTMLElement>("[data-grid-cell]")).filter(
            (cell) => Number(getComputedStyle(cell).opacity) > 0,
          );
          const titles = shown.map((cell) => cell.querySelector("article h3")?.textContent).join("|");
          if (titles && w.__views[w.__views.length - 1] !== titles) w.__views.push(titles);
        }
        if (performance.now() < 30000) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  const byPriceDesc = (list: readonly Product[]) => [...list].sort((a, b) => price(b) - price(a));
  const cases = [
    { url: "/collections/all?colour=espresso", expected: pageFor("all").products.filter(hasColour("espresso")) },
    { url: "/collections/loafer?sort=price-desc", expected: byPriceDesc(pageFor("loafer").products) },
    // Unknown colour, size, price and sort values: the default view, no error.
    { url: "/collections/all?colour=purple&size=99&price=cheap&sort=zzz", expected: pageFor("all").products },
  ];

  for (const { url, expected } of cases) {
    test(`${url}: layout shift is 0 at 390, the default view is never shown first, no console errors`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const errors = watchConsole(page);
      await recordViews(page);
      const response = await page.goto(url, { waitUntil: "networkidle" });
      expect(response?.status()).toBe(200);
      await startCls(page);
      await page.evaluate(() => document.fonts.ready);
      await expect(countLine(page)).toHaveText(shoes(expected.length));
      await expect(cardTitles(page)).toHaveText(titles(expected));
      await scrollThrough(page);
      expect(await readCls(page)).toBe(0);
      const views = await page.evaluate(() => (window as unknown as { __views: string[] }).__views);
      // Cards reveal a few at a time, so each painted view must be part of the
      // expected view, in its order; never a card or an order of the default view.
      const order = titles(expected);
      expect(views.length).toBeGreaterThan(0);
      for (const view of views) {
        const indexes = view.split("|").map((title) => order.indexOf(title));
        expect(indexes, view).not.toContain(-1);
        expect(indexes, view).toEqual([...indexes].sort((a, b) => a - b));
      }
      expect(views.at(-1)).toBe(order.join("|"));
      expect(await page.evaluate(() => document.documentElement.hasAttribute("data-view-pending"))).toBe(false);
      expect(errors).toEqual([]);
    });
  }

  test("failsafe: if the page script never runs, the browser is shown after 600 ms", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route("**/_next/static/chunks/**", (route) => route.abort());
    await page.goto("/collections/all?colour=espresso", { waitUntil: "domcontentloaded" });
    expect(await page.evaluate(() => document.documentElement.hasAttribute("data-view-pending"))).toBe(true);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.hasAttribute("data-view-pending")), { timeout: 1000 })
      .toBe(false);
    await expect(page.locator("[data-collection-grid]")).toHaveCSS("visibility", "visible");
  });

  test("an unfiltered URL is never held hidden", async ({ page }) => {
    await page.goto("/collections/all?utm_source=x", { waitUntil: "domcontentloaded" });
    expect(await page.evaluate(() => document.documentElement.hasAttribute("data-view-pending"))).toBe(false);
  });
});

test.describe("grid motion", () => {
  test("phones: left column slides in from the left, right column from the right, once", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    const cells = page.locator("[data-grid-cell]");
    await expect(cells.nth(0)).toHaveAttribute("data-motion-from", "left");
    await expect(cells.nth(1)).toHaveAttribute("data-motion-from", "right");
    await expect(cells.nth(2)).toHaveAttribute("data-motion-from", "left");
    // A card below the fold waits, then reveals once it is scrolled to.
    const last = cells.last();
    expect(await last.evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
    await scrollThrough(page);
    await expect(last).toHaveAttribute("data-motion-done", "");
    expect(await page.locator("[data-grid-cell]:not([data-motion-done])").count()).toBe(0);
  });

  test("desktop: cards rise (no side slide)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    expect(new Set(await page.locator("[data-grid-cell]").evaluateAll((els) => els.map((el) => el.getAttribute("data-motion-from"))))).toEqual(
      new Set(["up"]),
    );
  });

  test("after filtering, the new set fades up (no side slide) and is fully shown within 600 ms", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    await scrollThrough(page);
    await inlineOption(page, "Colour", "Stone").click();
    const sample = await page.locator("[data-grid-cell]").first().evaluate((el) => getComputedStyle(el).transform);
    // Moves on the y axis only (matrix(1, 0, 0, 1, 0, y)) or not at all.
    expect(sample === "none" || /^matrix\(1, 0, 0, 1, 0, [-\d.]+\)$/.test(sample)).toBe(true);
    await page.waitForTimeout(650);
    const shown = await page.locator("[data-grid-cell]").evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    expect(new Set(shown)).toEqual(new Set(["1"]));
  });
});

test.describe("page-change wipe", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("an internal link wipes, navigates client-side, focuses the heading and clears the panel", async ({ page }) => {
    const errors = watchConsole(page);
    await page.goto("/collections/court", { waitUntil: "networkidle" });
    const documents: string[] = [];
    page.on("request", (r) => r.resourceType() === "document" && documents.push(r.url()));
    const wipe = page.locator("[data-page-wipe]");
    const started = Date.now();
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Loafer" }).click();
    await expect(wipe).toHaveAttribute("data-active", "");
    await expect(page).toHaveURL(/\/collections\/loafer$/);
    await expect(wipe).not.toHaveAttribute("data-active", "");
    expect(Date.now() - started).toBeLessThan(1500);
    await expect(page).toHaveTitle("Loafer | Halden");
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    expect(documents).toEqual([]);
    // Back and forward still work.
    await page.goBack();
    await expect(page).toHaveURL(/\/collections\/court$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/collections\/loafer$/);
    expect(errors).toEqual([]);
  });

  test("no wipe for the current page or a modifier-click", async ({ page, context }) => {
    await page.goto("/collections/court", { waitUntil: "networkidle" });
    const wipe = page.locator("[data-page-wipe]");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Court" }).click();
    await page.waitForTimeout(100);
    await expect(wipe).not.toHaveAttribute("data-active", "");
    const opened = context.waitForEvent("page");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Cork" }).click({ modifiers: ["Control"] });
    const tab = await opened;
    await page.waitForTimeout(100);
    await expect(wipe).not.toHaveAttribute("data-active", "");
    await expect(page).toHaveURL(/\/collections\/court$/);
    await tab.close();
  });

  test("prefetching still runs for visible links", async ({ page }) => {
    const prefetched: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/collections/loafer")) prefetched.push(r.url());
    });
    await page.goto("/collections/court", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    expect(prefetched.length).toBeGreaterThan(0);
  });
});

test.describe("collection pages, reduced motion", () => {
  test.use({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });

  test("everything is visible at once, nothing moves, and navigation has no wipe", async ({ page }) => {
    await page.goto("/collections/all", { waitUntil: "load" });
    await waitForGrid(page);
    const hidden = await page.locator(MOTION_SELECTOR).evaluateAll((els) =>
      els.filter((el) => getComputedStyle(el).opacity !== "1").map((el) => el.outerHTML.slice(0, 80)),
    );
    expect(hidden).toEqual([]);
    await page.waitForTimeout(800);
    const moved = await page.locator(MOTION_SELECTOR).evaluateAll((els) =>
      els
        .filter((el) => {
          const t = getComputedStyle(el).transform;
          return t !== "none" && t !== "matrix(1, 0, 0, 1, 0, 0)";
        })
        .map((el) => el.outerHTML.slice(0, 80)),
    );
    expect(moved).toEqual([]);
    await expect(page.locator("[data-page-wipe]")).toBeHidden();
    await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Home" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("[data-page-wipe]")).not.toHaveAttribute("data-active", "");
  });
});

test.describe("collection pages, JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  test("every product is listed and the controls are hidden", async ({ page }) => {
    for (const target of pages) {
      await page.goto(`/collections/${target.handle}`);
      await expect(cardTitles(page)).toHaveText(titles(target.products));
      const hidden = await page.locator(MOTION_SELECTOR).evaluateAll((els) =>
        els.filter((el) => getComputedStyle(el).opacity !== "1").map((el) => el.outerHTML.slice(0, 80)),
      );
      expect(hidden).toEqual([]);
      await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(target.title);
      await expect(page.getByRole("button", { name: /^Filter/ })).toBeHidden();
      await expect(page.getByLabel("Sort by")).toBeHidden();
      await expect(countLine(page)).toHaveText(shoes(target.products.length));
    }
  });
});

test.describe("production only: phase 2 screenshots and videos", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(mode(testInfo) !== "start", "records the production build");
  });

  for (const size of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    test(`screenshots at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/collections/court", { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `${SHOTS}/collection-header-${size.width}.png` });

      await page.goto("/collections/all", { waitUntil: "networkidle" });
      await page.waitForTimeout(1000);
      const grid = page.locator("[data-collection-grid]");
      await page.evaluate((y) => window.scrollTo(0, y), await grid.evaluate((el) => el.getBoundingClientRect().top + window.scrollY - 120));
      await page.waitForTimeout(260);
      await page.screenshot({ path: `${SHOTS}/grid-mid-reveal-${size.width}.png` });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${SHOTS}/grid-revealed-${size.width}.png` });

      await page.evaluate(() => window.scrollTo(0, 0));
      if (size.width < 1024) {
        await page.getByRole("button", { name: /^Filter/ }).click();
        await page.getByRole("dialog", { name: "Filter" }).getByRole("button", { name: "Espresso", exact: true }).click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${SHOTS}/filter-sheet-open-${size.width}.png` });
        await page.getByRole("button", { name: /^Show / }).click();
      } else {
        await inlineOption(page, "Colour", "Espresso").click();
      }
      await page.waitForTimeout(900);
      await page.getByRole("list", { name: "Active filters" }).scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, -160));
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${SHOTS}/active-filter-chips-${size.width}.png` });

      await page.goto("/collections/court?colour=stone&price=under-120", { waitUntil: "networkidle" });
      await page.waitForTimeout(900);
      await page.getByText("No shoes match these filters.").scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${SHOTS}/empty-state-${size.width}.png` });
    });

    test(`video at ${size.width}x${size.height}: load, scroll, filter, sort, navigate with the wipe`, async ({ browser }) => {
      test.setTimeout(60_000);
      const context = await browser.newContext({ viewport: size, recordVideo: { dir: "test-results/videos", size } });
      const page = await context.newPage();
      await page.goto("/collections/all", { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(1600);
      const total = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
      for (let i = 1; i <= 20; i += 1) {
        await page.evaluate((y) => window.scrollTo(0, y), Math.round((total * 0.6 * i) / 20));
        await page.waitForTimeout(90);
      }
      await page.waitForTimeout(500);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
      await page.waitForTimeout(900);
      if (size.width < 1024) {
        await page.getByRole("button", { name: /^Filter/ }).click();
        await page.waitForTimeout(600);
        await page.getByRole("dialog", { name: "Filter" }).getByRole("button", { name: "Espresso", exact: true }).click();
        await page.waitForTimeout(500);
        await page.getByRole("button", { name: /^Show / }).click();
      } else {
        await inlineOption(page, "Colour", "Espresso").click();
      }
      await page.waitForTimeout(1200);
      await page.getByLabel("Sort by").selectOption("price-asc");
      await page.waitForTimeout(1200);
      await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Home" }).click();
      await page.waitForTimeout(1600);
      await page.goBack();
      await page.waitForTimeout(1000);
      const video = page.video();
      await context.close();
      await video?.saveAs(`${SHOTS}/collections-${size.width}x${size.height}.webm`);
    });
  }
});
