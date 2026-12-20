import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { getProduct, products } from "../../src/data/products";
import { euSizes } from "../../src/data/sizes";
import type { Product } from "../../src/types";
import {
  clsLimit,
  clsSizes,
  horizontalOverflow,
  nextFrames,
  readCls,
  readShifts,
  scrollThrough,
  startCls,
  waitForAnimations,
  watchConsole,
  widths,
} from "./helpers";

/**
 * Product pages (Phase 3). Expectations come from the typed data in
 * src/data/products.ts. The @smoke tests cover /products/ashby only.
 */

const price = (p: Product) => `$${Number.parseFloat(p.price.amount)}`;
const soldOut = (p: Product, colour: string, size: string) =>
  !p.variants.find((v) => v.colour === colour && v.size === size)!.availableForSale;

async function open(page: Page, path: string) {
  const response = await page.goto(path, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-product-ready]", { state: "attached" });
  return response;
}

function sizeRadio(page: Page, size: string) {
  return page.getByRole("radiogroup", { name: "Size (EU)" }).getByRole("radio", { name: new RegExp(`^${size}( Sold out)?$`) });
}

/** A colour swatch in the buy panel (cards below have colour dots with the same names). */
function swatch(page: Page, name: string) {
  return page.getByRole("group", { name: /^Colour:/ }).getByRole("button", { name, exact: true });
}

function mainAddButton(page: Page) {
  return page.locator("[data-add-button]").first();
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}

test.describe("product page, smoke", () => {
  test("/products/ashby: 200, title, noindex, no structured data, no console errors", { tag: "@smoke" }, async ({ page }) => {
    const errors = watchConsole(page);
    const response = await open(page, "/products/ashby");
    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    await expect(page).toHaveTitle("Ashby: low court shoe in suede | Halden");
    expect(await page.locator('meta[name="description"]').getAttribute("content")).toBeTruthy();
    expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  for (const width of [390, 1440]) {
    test(`axe finds 0 violations at ${width}`, { tag: "@smoke" }, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, "/products/ashby");
      expect(await axe(page)).toEqual([]);
    });
  }

  for (const width of widths) {
    test(`no horizontal overflow at ${width} while scrolling`, { tag: width <= 390 ? "@smoke" : [] }, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, "/products/ashby");
      let worst = await horizontalOverflow(page);
      await scrollThrough(page, async () => {
        worst = Math.max(worst, await horizontalOverflow(page));
      });
      expect(worst).toBeLessThanOrEqual(0);
    });
  }

  for (const size of clsSizes) {
    const limit = clsLimit(size.width);
    test(`layout shift ${limit.exact ? "is 0" : `is under ${limit.max}`} at ${size.width} (load and full scroll)`, { tag: "@smoke" }, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/products/ashby", { waitUntil: "networkidle" });
      await startCls(page);
      await page.evaluate(() => document.fonts.ready);
      await scrollThrough(page);
      const cls = await readCls(page);
      if (limit.exact) expect(cls, await readShifts(page)).toBe(0);
      else expect(cls, await readShifts(page)).toBeLessThan(limit.max);
    });
  }
});

test.describe("product pages", () => {
  for (const product of products) {
    test(`/products/${product.handle} shows its name, price, colours and sizes`, async ({ page }) => {
      await open(page, `/products/${product.handle}`);
      await expect(page).toHaveTitle(new RegExp(`^${product.title}: .+ in suede \\| Halden$`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(product.title);
      await expect(page.locator("main").getByText(price(product), { exact: true }).first()).toBeVisible();
      const swatches = page.getByRole("group", { name: /^Colour:/ }).getByRole("button");
      await expect(swatches).toHaveText(product.colours.map((c) => c.name));
      await expect(swatches.first()).toHaveAttribute("aria-pressed", "true");
      const first = product.colours[0].handle;
      for (const size of euSizes) {
        const radio = sizeRadio(page, size);
        await expect(radio).toHaveCount(1);
        if (soldOut(product, first, size)) await expect(radio).toBeDisabled();
        else await expect(radio).toBeEnabled();
      }
      await expect(page.locator("[data-fit-text]")).not.toBeEmpty();
    });
  }

  test("unknown product handle returns 404", async ({ page }) => {
    const response = await page.goto("/products/boots");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  });

  test("colour change updates the image, the URL and the available sizes", async ({ page }) => {
    const merrow = getProduct("merrow");
    await open(page, "/products/merrow");
    const gallery = page.locator("[data-gallery]");
    await expect(gallery).toHaveAttribute("data-colour", "stone");
    await expect(sizeRadio(page, "45")).toBeDisabled();
    await swatch(page, "Sand").click();
    await expect(gallery).toHaveAttribute("data-colour", "sand");
    await expect(page).toHaveURL(/\?colour=sand$/);
    await expect(page.getByRole("img", { name: `${merrow.title} in Sand, side profile` })).toBeAttached();
    await expect(sizeRadio(page, "45")).toBeEnabled();
    await waitForAnimations(page);
    expect(
      await page.locator('[data-gallery-track] [data-colour-layer="sand"]').first().evaluate((el) => getComputedStyle(el).opacity),
    ).toBe("1");
  });

  test("a colour in the URL is applied on load; an invalid one falls back to the first colour", async ({ page }) => {
    await open(page, "/products/soren?colour=espresso");
    await expect(page.locator("[data-gallery]")).toHaveAttribute("data-colour", "espresso");
    await expect(swatch(page, "Espresso")).toHaveAttribute("aria-pressed", "true");
    await expect(sizeRadio(page, "42")).toBeDisabled();
    await open(page, "/products/soren?colour=green");
    await expect(page.locator("[data-gallery]")).toHaveAttribute("data-colour", "sand");
    await expect(page).toHaveURL(/\/products\/soren$/);
  });

  test("a size sold out after a colour change is cleared and announced", async ({ page }) => {
    await open(page, "/products/merrow?colour=sand");
    await sizeRadio(page, "45").check();
    await swatch(page, "Stone").click();
    await expect(sizeRadio(page, "45")).toBeDisabled();
    await expect(sizeRadio(page, "45")).not.toBeChecked();
    await expect(page.locator("[data-product-status]")).toHaveText("EU 45 is sold out in Stone. Choose another size.");
    await expect(mainAddButton(page)).toHaveAccessibleName("Select a size");
  });

  test("sold-out sizes cannot be selected", async ({ page }) => {
    await open(page, "/products/ashby");
    const radio = sizeRadio(page, "46");
    await expect(radio).toBeDisabled();
    await expect(radio).toHaveAccessibleName("46 Sold out");
    await radio.locator("..").click({ force: true });
    await expect(radio).not.toBeChecked();
    await expect(mainAddButton(page)).toHaveAccessibleName("Select a size");
  });

  test("choosing a size shows the fit hint", async ({ page }) => {
    await open(page, "/products/soren");
    await sizeRadio(page, "43").check();
    await expect(page.locator("[data-fit-hint]")).toHaveText("EU 43 is about UK 9 and US 10. Runs slightly large. Size down if between sizes.");
    await expect(page.locator("[data-fit-scale]")).toHaveAttribute("data-fit", "1");
  });

  test("fit lines state the fit once", async ({ page }) => {
    const lines = {
      ashby: ["0", "True to size."],
      merrow: ["-1", "Runs small. Size up if between sizes."],
      soren: ["1", "Runs slightly large. Size down if between sizes."],
      marlo: ["-1", "Runs narrow. Size up for wide feet."],
    } as const;
    for (const [handle, [fit, text]] of Object.entries(lines)) {
      await open(page, `/products/${handle}`);
      await expect(page.locator("[data-fit-scale]")).toHaveAttribute("data-fit", fit);
      await expect(page.locator("[data-fit-text]")).toHaveText(text);
    }
  });

  test('"Select a size" scrolls to the picker, highlights it and announces', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, "/products/ashby");
    const add = mainAddButton(page);
    await expect(add).toHaveAccessibleName("Select a size");
    await add.click();
    await expect(page.locator("[data-product-status]")).toHaveText("Choose a size to continue");
    const picker = page.locator("[data-size-picker]");
    await expect(picker).toHaveAttribute("data-attention", /[01]/);
    await expect(picker).toBeInViewport();
    expect(await page.evaluate(() => localStorage.getItem("halden:cart"))).toBeNull();
  });

  test("add to bag adds a line, morphs to Added, and repeat adds raise the quantity; the badge persists", async ({ page }) => {
    await open(page, "/products/ashby");
    const badge = page.locator("[data-cart-badge]");
    await expect(badge).toHaveText("0");
    await sizeRadio(page, "42").check();
    const add = mainAddButton(page);
    await expect(add).toHaveAccessibleName("Add to bag");
    await add.click();
    await expect(add).toHaveAttribute("data-state", "added");
    await expect(add).toHaveAccessibleName("Added");
    await expect(badge).toHaveText("1");
    await expect(page.locator("[data-product-status]")).toHaveText("Added to bag: Ashby, Stone, EU 42.");
    // Phase 4: the cart drawer opens after an add; close it to add again.
    await expect(page.locator("[data-cart-drawer]")).toHaveAttribute("data-open", "true");
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-cart-drawer]")).toHaveAttribute("data-open", "false");
    await add.click();
    await expect(badge).toHaveText("2");
    await expect(add).toHaveAttribute("data-state", "ready", { timeout: 4000 });
    const lines = await page.evaluate(() => JSON.parse(localStorage.getItem("halden:cart") ?? "[]"));
    expect(lines).toEqual([
      {
        variantId: "gid://halden/ProductVariant/ashby-stone-42",
        handle: "ashby",
        colour: "stone",
        size: "42",
        unitPrice: { amount: "129.00", currencyCode: "USD" },
        quantity: 2,
      },
    ]);
    await page.reload({ waitUntil: "networkidle" });
    await expect(badge).toHaveText("2");
    await expect(page.getByRole("link", { name: "View bag" })).toHaveAttribute("href", "/cart");
  });

  test("sticky buy bar appears after scrolling past the button at 390 and hides when it is back", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, "/products/ashby");
    const bar = page.locator("[data-buy-bar]");
    await expect(bar).toHaveAttribute("data-visible", "false");
    await expect(bar).toBeHidden();
    const bottom = await mainAddButton(page).evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY);
    await page.evaluate((y) => window.scrollTo(0, y + 50), bottom);
    await expect(bar).toHaveAttribute("data-visible", "true");
    await expect(bar).toBeVisible();
    await expect(bar).toContainText("Ashby");
    await expect(bar).toContainText("Stone");
    await expect(bar).toContainText("$129");
    await expect(bar.getByRole("button")).toHaveAccessibleName("Select a size");
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(bar).toHaveAttribute("data-visible", "false");
  });

  test("sticky buy bar never shows at 1440", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "/products/ashby");
    const bar = page.locator("[data-buy-bar]");
    await scrollThrough(page, async () => {
      await expect(bar).toBeHidden();
    });
  });

  test("gallery dots follow the swipe", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, "/products/ashby");
    const dot = (n: number) => page.getByRole("button", { name: `Show image ${n} of 3` });
    await expect(dot(1)).toHaveAttribute("aria-current", "true");
    await page.locator("[data-gallery-track]").evaluate((track) => track.scrollTo({ left: track.clientWidth, behavior: "instant" }));
    await expect(dot(2)).toHaveAttribute("aria-current", "true");
    await expect(dot(1)).not.toHaveAttribute("aria-current", "true");
    await dot(3).click();
    await expect
      .poll(() => page.locator("[data-gallery-track]").evaluate((t) => Math.round(t.scrollLeft / t.clientWidth)))
      .toBe(2);
  });

  test("lightbox traps focus, closes on Escape and returns focus", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, "/products/ashby");
    const frame = page.locator("[data-frame]").first();
    await frame.click();
    const dialog = page.getByRole("dialog", { name: "Ashby in Stone, full screen" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(dialog.getByRole("button", { name: "Close full screen" })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");
    for (let i = 0; i < 5; i += 1) {
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    await dialog.getByRole("button", { name: "Next image" }).click();
    await expect(dialog.getByText("2 of 3")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page.locator("[data-frame]").nth(1)).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  });

  test("lightbox image pans by drag within its edges", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, "/products/ashby");
    await page.locator("[data-frame]").first().click();
    const image = page.locator("[data-pan-image]");
    await expect(image).toHaveCSS("transform", /matrix\(2, 0, 0, 2/);
    const box = (await page.locator("[data-pan-stage]").boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 2000, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    const x = await image.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
    const limit = await image.evaluate((el) => ((el as HTMLElement).offsetWidth * 2 - el.parentElement!.clientWidth) / 2);
    expect(x).toBeCloseTo(limit, 0);
  });

  test("size guide drawer: table, fit guide, focus trap, Escape and focus return", async ({ page }) => {
    await open(page, "/products/marlo");
    const opener = page.getByRole("button", { name: "Size guide" });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Size guide" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close size guide" })).toBeFocused();
    await expect(dialog.locator("tbody tr")).toHaveCount(7);
    await expect(dialog).toContainText("UK and US sizes are approximate equivalents");
    await expect(dialog).toContainText("How to measure");
    await expect(dialog).toContainText("Fit in the Cork collection");
    await expect(dialog).toContainText("Runs narrow. Size up for wide feet.");
    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  for (const width of [390, 1440]) {
    test(`axe finds 0 violations with the size guide and the lightbox open at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, "/products/ashby");
      await page.getByRole("button", { name: "Size guide" }).click();
      await expect(page.getByRole("dialog", { name: "Size guide" })).toBeVisible();
      await waitForAnimations(page);
      expect(await axe(page)).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Size guide" })).toBeHidden();
      await page.locator("[data-frame]").first().click();
      await expect(page.getByRole("dialog", { name: /full screen$/ })).toBeVisible();
      await waitForAnimations(page);
      expect(await axe(page)).toEqual([]);
    });
  }

  test("accordions toggle with aria-expanded; Care holds the suede care guide", async ({ page }) => {
    await open(page, "/products/ashby");
    const details = page.getByRole("button", { name: "Details" });
    const care = page.getByRole("button", { name: "Care" });
    await expect(details).toHaveAttribute("aria-expanded", "true");
    await expect(care).toHaveAttribute("aria-expanded", "false");
    const carePanel = page.locator("#accordion-care");
    await expect(carePanel).toBeHidden();
    await care.focus();
    await page.keyboard.press("Enter");
    await expect(care).toHaveAttribute("aria-expanded", "true");
    await expect(carePanel).toBeVisible();
    for (const word of ["Brush", "Protect", "Water and stains", "Drying", "Storage", "away from radiators"]) {
      await expect(carePanel).toContainText(word);
    }
    await page.keyboard.press("Space");
    await expect(care).toHaveAttribute("aria-expanded", "false");
    await expect(carePanel).toBeHidden();
  });

  test("complete the look and recently viewed", async ({ page }) => {
    const ashby = getProduct("ashby");
    await open(page, "/products/ashby");
    const look = page.getByRole("region", { name: "Complete the look" });
    await expect(look.locator("article h3")).toHaveText(getProduct(ashby.completeTheLook).title);
    await expect(page.locator("[data-recently-viewed]")).toHaveCount(0);
    await open(page, "/products/calder");
    await open(page, "/products/quay");
    const recent = page.locator("[data-recently-viewed] article h3");
    await expect(recent).toHaveText(["Calder", "Ashby"]);
    await page.evaluate(() => localStorage.setItem("halden:recently-viewed", "not json"));
    await open(page, "/products/ellis");
    await expect(page.locator("[data-recently-viewed]")).toHaveCount(0);
  });

  test("recently viewed shows at most 6 and never the current product", async ({ page }) => {
    for (const product of products) await open(page, `/products/${product.handle}`);
    await open(page, "/products/ashby");
    const recent = page.locator("[data-recently-viewed] article h3");
    await expect(recent).toHaveCount(6);
    await expect(recent).not.toContainText(["Ashby"]);
    await expect(recent.first()).toHaveText("Tobin");
  });
});

test.describe("product page, reduced motion", () => {
  test.use({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });

  test("everything is visible at once and nothing moves", async ({ page }) => {
    await page.goto("/products/ashby", { waitUntil: "load" });
    await nextFrames(page);
    const names = page.locator("main h1, main [data-fit-marker]");
    const hidden = await names.evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity !== "1").length);
    expect(hidden).toBe(0);
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
    expect(running).toBe(0);
    await expect(page.getByText("$129", { exact: true }).first()).toBeVisible();
    const bottom = await mainAddButton(page).evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY);
    await page.evaluate((y) => window.scrollTo(0, y + 50), bottom);
    await expect(page.locator("[data-buy-bar]")).toHaveAttribute("data-visible", "true");
    expect(await page.locator("[data-buy-bar]").evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
  });
});

test.describe("product page, JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  test("name, price, details, accordion content and the first colour's images show; buying controls are hidden", async ({ page }) => {
    const ashby = getProduct("ashby");
    await page.goto("/products/ashby");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ashby");
    await expect(page.getByText("$129", { exact: true }).first()).toBeVisible();
    await expect(page.getByText(ashby.description)).toBeVisible();
    for (const id of ["details", "materials", "care", "shipping"]) await expect(page.locator(`#accordion-${id}`)).toBeVisible();
    await expect(page.locator("#accordion-care")).toContainText("away from radiators");
    for (const view of ["side profile", "pair seen from above", "close-up of the cream leather heel tab"]) {
      const image = page.getByRole("img", { name: `Ashby in Stone, ${view}` });
      await expect(image).toBeAttached();
      expect(await image.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    }
    await expect(swatch(page, "Stone")).toBeHidden();
    await expect(page.locator("[data-size-picker]")).toBeHidden();
    await expect(page.locator("[data-add-button]")).toHaveCount(2);
    for (const button of await page.locator("[data-add-button]").all()) await expect(button).toBeHidden();
    await expect(page.locator("[data-buy-bar]")).toBeHidden();
  });
});
