import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { getProduct } from "../../src/data/products";
import { CHECKOUT_NOTE, CONCEPT_NOTICE, TAX_NOTE } from "../../src/data/store";
import type { CheckoutDetails, PlacedOrder } from "../../src/lib/checkout";
import type { CartLine } from "../../src/lib/cart";
import type { ColourHandle, EuSize, ProductHandle } from "../../src/types";
import {
  clsSizes,
  horizontalOverflow,
  readCls,
  readShifts,
  scrollThrough,
  startCls,
  traceShifts,
  waitForAnimations,
  watchConsole,
  widths,
} from "./helpers";

/**
 * Cart drawer, fly-to-cart, /cart, checkout and confirmation (Phase 4).
 * Stored state is seeded once per tab (a sessionStorage flag), so a reload
 * keeps whatever the test changed.
 */

const CART_KEY = "halden:cart";
const DRAFT_KEY = "halden:checkout";
const ORDER_KEY = "halden:order";

function line(handle: ProductHandle, colour: ColourHandle, size: EuSize, quantity = 1): CartLine {
  return {
    variantId: `gid://halden/ProductVariant/${handle}-${colour}-${size}`,
    handle,
    colour,
    size,
    quantity,
    unitPrice: getProduct(handle).price,
  };
}

const DETAILS: CheckoutDetails = {
  email: "sample@example.com",
  name: "Sample Person",
  address1: "1 Sample Street",
  address2: "",
  city: "Sampleton",
  region: "",
  postcode: "00000",
  country: "US",
  phone: "",
  method: "standard",
};

const ORDER: PlacedOrder = {
  number: "HLD-SAMPLE-1042",
  details: DETAILS,
  lines: [
    {
      variantId: "gid://halden/ProductVariant/ashby-stone-42",
      title: "Ashby",
      colourName: "Stone",
      size: "42",
      quantity: 1,
      lineCents: 12900,
      image: { src: "/placeholders/ashby-stone-side.svg", width: 1600, height: 2000 },
    },
  ],
  subtotalCents: 12900,
  shippingCents: 1200,
  totalCents: 14100,
};

interface Seed {
  cart?: readonly CartLine[] | unknown;
  draft?: CheckoutDetails;
  order?: PlacedOrder;
}

/** Seeds storage once per tab, before any page script runs. */
async function seed(page: Page, { cart, draft, order }: Seed) {
  await page.addInitScript(
    ({ cart, draft, order, keys }) => {
      if (sessionStorage.getItem("__seeded")) return;
      sessionStorage.setItem("__seeded", "1");
      if (cart) localStorage.setItem(keys.cart, JSON.stringify(cart));
      if (draft) sessionStorage.setItem(keys.draft, JSON.stringify(draft));
      if (order) sessionStorage.setItem(keys.order, JSON.stringify(order));
    },
    { cart, draft, order, keys: { cart: CART_KEY, draft: DRAFT_KEY, order: ORDER_KEY } },
  );
}

const drawer = (page: Page) => page.locator("[data-cart-drawer]");
const drawerLines = (page: Page) => page.locator("[data-cart-drawer] [data-cart-line]");
const pageLines = (page: Page) => page.locator("[data-cart-page] [data-cart-line]");

async function openProduct(page: Page, path = "/products/ashby") {
  await page.goto(path, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-product-ready]", { state: "attached" });
}

async function addAshby42(page: Page) {
  await page.getByRole("radiogroup", { name: "Size (EU)" }).getByRole("radio", { name: /^42$/ }).check();
  await page.locator("[data-add-button]").first().click();
}

async function openDrawer(page: Page) {
  await page.locator("[data-cart-target]").click();
  await expect(drawer(page)).toHaveAttribute("data-open", "true");
  await waitForAnimations(page);
}

async function openCheckout(page: Page, step = "contact") {
  await page.goto(`/checkout?step=${step}`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-checkout]", { state: "attached" });
  await waitForAnimations(page);
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}

/** Every page state the a11y and overflow checks cover. */
const states: { name: string; open: (page: Page) => Promise<void> }[] = [
  {
    name: "drawer open",
    open: async (page) => {
      await seed(page, { cart: [line("ashby", "stone", "42"), line("ashby", "stone", "46")] });
      await page.goto("/collections/all", { waitUntil: "networkidle" });
      await openDrawer(page);
    },
  },
  {
    name: "/cart",
    open: async (page) => {
      await seed(page, { cart: [line("ashby", "stone", "42"), line("ashby", "stone", "46")] });
      await page.goto("/cart", { waitUntil: "networkidle" });
      await expect(pageLines(page)).toHaveCount(2);
      await waitForAnimations(page);
    },
  },
  ...(["contact", "delivery", "review"] as const).map((step) => ({
    name: `checkout ${step}`,
    open: async (page: Page) => {
      await seed(page, { cart: [line("ellis", "sand", "42")], draft: DETAILS });
      await openCheckout(page, step);
      await expect(page.locator("[data-checkout-step]")).toHaveAttribute("data-checkout-step", step);
    },
  })),
  {
    name: "confirmation",
    open: async (page) => {
      await seed(page, { order: ORDER });
      await page.goto("/checkout/confirmation", { waitUntil: "networkidle" });
      await expect(page.locator("[data-confirmation]")).toBeVisible();
      await waitForAnimations(page);
    },
  },
];

test.describe("cart, smoke", () => {
  test("add to bag flies to the bag, then the drawer opens with the line", { tag: "@smoke" }, async ({ page }) => {
    const errors = watchConsole(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openProduct(page);
    // Count every flying clone, however short-lived.
    await page.evaluate(() => {
      const w = window as unknown as { __flights: number };
      w.__flights = 0;
      new MutationObserver((records) => {
        for (const record of records)
          for (const node of record.addedNodes) if (node instanceof Element && node.hasAttribute("data-cart-flight")) w.__flights += 1;
      }).observe(document.body, { childList: true });
    });
    await addAshby42(page);
    await expect(page.locator("[data-cart-badge]")).toHaveText("1");
    await expect(drawer(page)).toHaveAttribute("data-open", "true");
    expect(await page.evaluate(() => (window as unknown as { __flights: number }).__flights)).toBe(1);
    await expect(page.locator("[data-cart-flight]")).toHaveCount(0);
    await expect(drawerLines(page)).toHaveCount(1);
    await expect(drawerLines(page).first()).toContainText("Ashby");
    await expect(drawerLines(page).first()).toContainText("Stone · EU 42");
    await expect(drawerLines(page).first()).toContainText("$129");
    await expect(page.getByRole("button", { name: "Close bag" })).toBeFocused();
    await expect(page.getByRole("dialog", { name: /Your bag/ })).toHaveAttribute("aria-modal", "true");
    expect(errors).toEqual([]);
  });

  test("axe finds 0 violations with the drawer open at 390", { tag: "@smoke" }, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await states[0].open(page);
    expect(await axe(page)).toEqual([]);
  });

  test("checkout contact step: noindex, notes, and axe finds 0 violations at 390", { tag: "@smoke" }, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seed(page, { cart: [line("ashby", "stone", "42")] });
    const response = await page.goto("/checkout", { waitUntil: "networkidle" });
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    await expect(page).toHaveTitle("Checkout | Halden");
    await expect(page).toHaveURL(/\/checkout\?step=contact$/);
    await expect(page.locator("[data-checkout-step] [data-checkout-note]")).toHaveText(CHECKOUT_NOTE);
    await expect(page.locator("[data-checkout-step] [data-concept-notice]")).toHaveText(CONCEPT_NOTICE);
    await waitForAnimations(page);
    expect(await axe(page)).toEqual([]);
  });
});

test.describe("cart drawer", () => {
  test("stepper raises and lowers the quantity within 1 to 10 and announces it", async ({ page }) => {
    await seed(page, { cart: [line("ashby", "stone", "42", 9)] });
    await page.goto("/", { waitUntil: "networkidle" });
    await openDrawer(page);
    const row = drawerLines(page).first();
    const more = row.getByRole("button", { name: "Increase quantity of Ashby, Stone, EU 42" });
    const less = row.getByRole("button", { name: "Decrease quantity of Ashby, Stone, EU 42" });
    await more.click();
    await expect(row.locator("[data-quantity]")).toHaveText("10");
    await expect(page.locator("[data-cart-drawer] [data-cart-status]")).toHaveText("Quantity of Ashby, Stone, EU 42 is now 10.");
    await expect(more).toHaveAttribute("aria-disabled", "true");
    // Playwright waits for aria-disabled buttons to enable, so press it from the keyboard.
    await more.focus();
    await page.keyboard.press("Enter");
    await expect(row.locator("[data-quantity]")).toHaveText("10");
    await expect(page.locator("[data-cart-drawer] [data-cart-status]")).toHaveText("The bag holds up to 10 of each pair.");
    await expect(more).toBeFocused();
    await less.click();
    await expect(row.locator("[data-quantity]")).toHaveText("9");
    await expect(row.locator("[data-line-price]")).toHaveText("$1,161");
    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), CART_KEY);
    expect(stored[0].quantity).toBe(9);
  });

  test("remove announces, moves focus, and the empty state links to every shoe", async ({ page }) => {
    await seed(page, { cart: [line("ashby", "stone", "42"), line("calder", "sand", "42")] });
    await page.goto("/", { waitUntil: "networkidle" });
    await openDrawer(page);
    await drawerLines(page).first().getByRole("button", { name: /^Remove/ }).click();
    await expect(page.locator("[data-cart-drawer] [data-cart-status]")).toHaveText("Removed Ashby, Stone, EU 42 from the bag.");
    await expect(drawerLines(page)).toHaveCount(1);
    await expect(drawerLines(page).first().getByRole("button", { name: /^Remove/ })).toBeFocused();
    await drawerLines(page).first().getByRole("button", { name: /^Remove/ }).click();
    await expect(page.locator("[data-cart-drawer] [data-cart-empty]")).toContainText("Your bag is empty.");
    await expect(page.locator("#cart-drawer-title")).toBeFocused();
    await expect(page.locator("[data-cart-drawer]").getByRole("link", { name: "Shop all shoes" })).toHaveAttribute("href", "/collections/all");
    await expect(page.locator("[data-cart-badge]")).toHaveText("0");
  });

  test("free-shipping bar changes at the $200 threshold", async ({ page }) => {
    await seed(page, { cart: [line("ashby", "stone", "42")] });
    // Condition wait, not networkidle: on / networkidle also waits for every link prefetch, which ran past the
    // 30 s budget on a loaded machine (Phase 6b). The badge reads the stored bag only once the header has hydrated.
    await page.goto("/");
    await expect(page.locator("[data-cart-badge]")).toHaveText("1");
    await openDrawer(page);
    const text = page.locator("[data-cart-drawer] [data-free-shipping-text]");
    const fill = page.locator("[data-cart-drawer] [data-free-shipping-fill]");
    await expect(text).toHaveText("$71 away from free shipping");
    expect(Number(await fill.getAttribute("data-progress"))).toBeCloseTo(129 / 200, 3);
    await page.getByRole("button", { name: "Increase quantity of Ashby, Stone, EU 42" }).click();
    await expect(text).toHaveText("Free shipping unlocked");
    await expect(fill).toHaveAttribute("data-progress", "1");
    await expect(page.locator("[data-cart-drawer] [data-subtotal]")).toHaveText("$258");
  });

  test("the bag persists across a reload", async ({ page }) => {
    await openProduct(page);
    await addAshby42(page);
    await expect(drawerLines(page)).toHaveCount(1);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("[data-cart-badge]")).toHaveText("1");
    await openDrawer(page);
    await expect(drawerLines(page)).toHaveCount(1);
    await expect(drawerLines(page).first()).toContainText("Stone · EU 42");
  });

  test("an unknown stored variant is dropped; a sold-out one is marked and left out of the totals", async ({ page }) => {
    await seed(page, {
      cart: [
        line("ashby", "stone", "42"),
        line("ashby", "stone", "46"), // sold out (sample stock)
        { ...line("ashby", "stone", "42"), variantId: "gid://halden/ProductVariant/boot-black-42" },
      ],
    });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect
      .poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]").length, CART_KEY))
      .toBe(2);
    await openDrawer(page);
    await expect(drawerLines(page)).toHaveCount(2);
    const soldOut = page.locator('[data-cart-drawer] [data-cart-line][data-available="false"]');
    await expect(soldOut).toContainText("Sold out in Stone, EU 46. It is not counted in the total.");
    await expect(soldOut.locator("[data-stepper]")).toHaveCount(0);
    await expect(page.locator("[data-cart-drawer] [data-subtotal]")).toHaveText("$129");
    await soldOut.getByRole("button", { name: /^Remove/ }).click();
    await expect(drawerLines(page)).toHaveCount(1);
  });

  test("focus stays inside; Escape closes and focus returns to the bag button", async ({ page }) => {
    await seed(page, { cart: [line("ashby", "stone", "42")] });
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    const bag = page.locator("[data-cart-target]");
    await bag.focus();
    await page.keyboard.press("Enter");
    await expect(drawer(page)).toHaveAttribute("data-open", "true");
    await expect(bag).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: "Close bag" })).toBeFocused();
    for (let i = 0; i < 14; i += 1) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest("#cart-drawer")))).toBe(true);
    }
    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press("Shift+Tab");
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest("#cart-drawer")))).toBe(true);
    }
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("hidden");
    await page.keyboard.press("Escape");
    await expect(drawer(page)).toHaveAttribute("data-open", "false");
    await expect(bag).toBeFocused();
    await expect(bag).toHaveAttribute("aria-expanded", "false");
  });

  test("Continue shopping closes; View bag goes to /cart and closes", async ({ page }) => {
    await seed(page, { cart: [line("ashby", "stone", "42")] });
    await page.goto("/", { waitUntil: "networkidle" });
    await openDrawer(page);
    await page.getByRole("button", { name: "Continue shopping" }).click();
    await expect(drawer(page)).toHaveAttribute("data-open", "false");
    await openDrawer(page);
    await page.locator("[data-cart-drawer]").getByRole("link", { name: "View bag" }).click();
    await expect(page).toHaveURL(/\/cart$/);
    await expect(drawer(page)).toHaveAttribute("data-open", "false");
  });

  test("the header stays in view while the drawer is open", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openProduct(page);
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(page.locator("header")).toHaveAttribute("data-hidden", "true");
    await page.evaluate(() => window.scrollTo(0, 0));
    await addAshby42(page);
    await expect(drawer(page)).toHaveAttribute("data-open", "true");
    await expect(page.locator("header")).toHaveAttribute("data-hidden", "false");
  });

  test("sticky bar add flies too and opens the drawer; focus returns to its button", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openProduct(page);
    await page.getByRole("radiogroup", { name: "Size (EU)" }).getByRole("radio", { name: /^43$/ }).check();
    const bottom = await page.locator("[data-add-button]").first().evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY);
    await page.evaluate((y) => window.scrollTo(0, y + 400), bottom);
    const bar = page.locator("[data-buy-bar]");
    await expect(bar).toHaveAttribute("data-visible", "true");
    await bar.getByRole("button", { name: "Add to bag" }).click();
    await expect(page.locator("header")).toHaveAttribute("data-hidden", "false");
    await expect(drawer(page)).toHaveAttribute("data-open", "true");
    await expect(drawerLines(page).first()).toContainText("Stone · EU 43");
    await page.keyboard.press("Escape");
    await expect(bar.locator("[data-add-button]")).toBeFocused();
  });
});

test.describe("/cart page", () => {
  test("title, noindex, lines, summary with standard shipping and the tax note, checkout link", async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page, { cart: [line("ashby", "stone", "42")] });
    const response = await page.goto("/cart", { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    await expect(page).toHaveTitle("Bag | Halden");
    expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your bag");
    await expect(pageLines(page)).toHaveCount(1);
    const totals = page.locator("[data-cart-page] [data-order-totals]");
    await expect(totals.locator("[data-subtotal]")).toHaveText("$129");
    await expect(totals.locator("[data-shipping]")).toHaveText("$12");
    await expect(totals.locator("[data-total]")).toHaveText("$141");
    await expect(page.locator("[data-cart-page] [data-tax-note]")).toHaveText(TAX_NOTE);
    await expect(page.locator("[data-cart-page]").getByRole("link", { name: "Checkout" })).toHaveAttribute("href", "/checkout");
    await page.getByRole("button", { name: "Increase quantity of Ashby, Stone, EU 42" }).click();
    await expect(totals.locator("[data-shipping]")).toHaveText("Free");
    await expect(totals.locator("[data-total]")).toHaveText("$258");
    expect(errors).toEqual([]);
  });

  test("empty state", async ({ page }) => {
    await page.goto("/cart", { waitUntil: "networkidle" });
    await expect(page.locator("[data-cart-page] [data-cart-empty]")).toContainText("Your bag is empty.");
    await expect(page.locator("[data-cart-page]").getByRole("link", { name: "Shop all shoes" })).toHaveAttribute("href", "/collections/all");
  });

  test("the bag button on /cart is a plain link, not a drawer", async ({ page }) => {
    await page.goto("/cart", { waitUntil: "networkidle" });
    await expect(page.locator("[data-cart-target]")).not.toHaveAttribute("aria-haspopup", "dialog");
  });
});

test.describe("/cart, JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("says calmly that the bag needs JavaScript", async ({ page }) => {
    await page.goto("/cart");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your bag");
    // Playwright text queries skip <noscript>, so the paragraph is found by CSS.
    const message = page.locator("main noscript p");
    await expect(message).toBeVisible();
    await expect(message).toContainText("Your bag is kept in this browser and needs JavaScript to show.");
    await expect(page.locator("[data-cart-drawer]")).toBeHidden();
  });
});

test.describe("checkout", () => {
  test("validation: error summary, inline errors, focus on the first error", async ({ page }) => {
    await seed(page, { cart: [line("ashby", "stone", "42")] });
    await openCheckout(page);
    await page.getByRole("button", { name: "Continue to delivery" }).click();
    const email = page.locator("#checkout-email");
    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(email).toHaveAccessibleDescription(/Enter your email address\./);
    await expect(page.locator("[data-error-summary]")).toContainText("Please check 1 field");
    await email.fill("not-an-email");
    await expect(page.locator("#checkout-email-error")).toContainText("in the right format");
    await email.fill("sample@example.com");
    await expect(page.locator("[data-error-summary]")).toHaveCount(0);
    await page.getByRole("button", { name: "Continue to delivery" }).click();
    await expect(page).toHaveURL(/step=delivery$/);

    await page.getByRole("button", { name: "Continue to review" }).click();
    await expect(page.locator("#checkout-name")).toBeFocused();
    await expect(page.locator("[data-error-summary]")).toContainText("Please check 4 fields");
    await page.locator("[data-error-summary]").getByRole("link", { name: /^Postcode/ }).click();
    await expect(page.locator("#checkout-postcode")).toBeFocused();
    await page.locator("#checkout-phone").fill("call me");
    await page.getByRole("button", { name: "Continue to review" }).click();
    await expect(page.locator("[data-error-summary]")).toContainText("Please check 5 fields");
  });

  test("fields have the right types, labels and autocomplete", async ({ page }) => {
    await seed(page, { cart: [line("ashby", "stone", "42")], draft: DETAILS });
    await openCheckout(page);
    await expect(page.getByRole("textbox", { name: "Email" }).and(page.locator("#checkout-email"))).toHaveAttribute("type", "email");
    await expect(page.locator("#checkout-email")).toHaveAttribute("autocomplete", "email");
    await openCheckout(page, "delivery");
    const expected: Record<string, [string, string]> = {
      name: ["text", "name"],
      address1: ["text", "address-line1"],
      address2: ["text", "address-line2"],
      city: ["text", "address-level2"],
      region: ["text", "address-level1"],
      postcode: ["text", "postal-code"],
      phone: ["tel", "tel"],
    };
    for (const [field, [type, autocomplete]] of Object.entries(expected)) {
      const input = page.locator(`#checkout-${field}`);
      await expect(input).toHaveAttribute("type", type);
      await expect(input).toHaveAttribute("autocomplete", autocomplete);
      expect(await page.locator(`label[for="checkout-${field}"]`).count()).toBe(1);
    }
    await expect(page.locator("#checkout-country")).toHaveAttribute("autocomplete", "country");
    await expect(page.getByRole("group", { name: "Delivery method" }).getByRole("radio")).toHaveCount(2);
  });

  test("steps follow the URL: Back and Forward, the in-form back button, and refresh keeps the details", async ({ page }) => {
    await seed(page, { cart: [line("ashby", "stone", "42")] });
    await openCheckout(page);
    await page.locator("#checkout-email").fill("sample@example.com");
    await page.getByRole("button", { name: "Continue to delivery" }).click();
    await expect(page).toHaveURL(/step=delivery$/);
    await expect(page.locator("#checkout-step-title")).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL(/step=contact$/);
    await expect(page.locator("[data-checkout-step]")).toHaveAttribute("data-checkout-step", "contact");
    await expect(page.locator("#checkout-email")).toHaveValue("sample@example.com");
    await page.goForward();
    await expect(page.locator("[data-checkout-step]")).toHaveAttribute("data-checkout-step", "delivery");
    for (const [field, value] of [["name", "Sample Person"], ["address1", "1 Sample Street"], ["city", "Sampleton"], ["postcode", "00000"]]) {
      await page.locator(`#checkout-${field}`).fill(value);
    }
    await page.getByLabel("Express delivery").check();
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("#checkout-name")).toHaveValue("Sample Person");
    await expect(page.getByLabel("Express delivery")).toBeChecked();
    await page.getByRole("button", { name: "Continue to review" }).click();
    await expect(page).toHaveURL(/step=review$/);
    await expect(page.locator("[data-checkout-step] [data-shipping]")).toHaveText("$25");
    await page.getByRole("button", { name: "Back to delivery" }).click();
    await expect(page).toHaveURL(/step=delivery$/);
    // Details live in sessionStorage only.
    expect(await page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY)).toBeNull();
    expect(await page.evaluate((key) => sessionStorage.getItem(key), DRAFT_KEY)).toContain("Sample Person");
  });

  test("a later step in the URL without the details falls back to the first missing step", async ({ page }) => {
    await seed(page, { cart: [line("ashby", "stone", "42")] });
    await page.goto("/checkout?step=review", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/step=contact$/);
    await expect(page.locator("[data-checkout-step]")).toHaveAttribute("data-checkout-step", "contact");
  });

  test("the concept notes are on every step, and no card or payment field exists", async ({ page }) => {
    await seed(page, { cart: [line("ashby", "stone", "42")], draft: DETAILS });
    for (const step of ["contact", "delivery", "review"]) {
      await openCheckout(page, step);
      const panel = page.locator(`[data-checkout-step="${step}"]`);
      await expect(panel.locator("[data-checkout-note]")).toHaveText(CHECKOUT_NOTE);
      await expect(panel.locator("[data-concept-notice]")).toHaveText(CONCEPT_NOTICE);
      const payment = await page.evaluate(() =>
        Array.from(document.querySelectorAll("main input, main select, main textarea")).filter((el) => {
          const text = `${el.getAttribute("name")} ${el.id} ${el.getAttribute("autocomplete")} ${el.getAttribute("placeholder")} ${(el as HTMLInputElement).labels?.[0]?.textContent ?? ""}`.toLowerCase();
          return /cc-|card|cvc|cvv|expir|payment|iban|account/.test(text);
        }).length,
      );
      expect(payment, step).toBe(0);
    }
    await expect(page.locator("[data-payment-note]")).toContainText("Nothing is sent anywhere.");
    await expect(page.locator("[data-checkout-step]").getByText(TAX_NOTE)).toBeVisible();
  });

  test("placing the order shows the confirmation, empties the bag and keeps no details in localStorage", async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page, { cart: [line("ashby", "stone", "42"), line("ashby", "stone", "46")], draft: DETAILS });
    await openCheckout(page, "review");
    await page.getByRole("button", { name: "Place concept order" }).click();
    await expect(page).toHaveURL(/\/checkout\/confirmation$/);
    await expect(page).toHaveTitle("Thank you | Halden");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you");
    await expect(page.locator("[data-order-number]")).toHaveText(/^HLD-SAMPLE-\d{4}$/);
    await expect(page.getByText("Sample order number")).toBeVisible();
    await expect(page.locator("[data-confirmation] [data-order-lines] li")).toHaveCount(1);
    await expect(page.locator("[data-confirmation-address]")).toContainText("1 Sample Street");
    await expect(page.locator("[data-confirmation] [data-concept-notice]")).toHaveText(CONCEPT_NOTICE);
    await expect(page.locator("[data-confirmation]").getByRole("link", { name: "Continue shopping" })).toBeVisible();
    await expect(page.locator("[data-cart-badge]")).toHaveText("0");
    const local = await page.evaluate(() => JSON.stringify({ ...localStorage }));
    for (const value of [DETAILS.email, DETAILS.name, DETAILS.address1, DETAILS.postcode]) expect(local).not.toContain(value);
    expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), CART_KEY)).toEqual([]);
    expect(await page.evaluate((key) => sessionStorage.getItem(key), DRAFT_KEY)).toBeNull();
    expect(errors).toEqual([]);
  });

  test("the confirmation without an order redirects to /cart", async ({ page }) => {
    await page.goto("/checkout/confirmation");
    await expect(page).toHaveURL(/\/cart$/);
  });

  test("an empty bag has nothing to check out", async ({ page }) => {
    await openCheckout(page);
    await expect(page.locator("[data-checkout-empty]")).toContainText("There is nothing to check out.");
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("no flight; the badge updates and the drawer opens without sliding; checkout still works", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openProduct(page);
    await page.evaluate(() => {
      const w = window as unknown as { __flights: number };
      w.__flights = 0;
      new MutationObserver((records) => {
        for (const record of records)
          for (const node of record.addedNodes) if (node instanceof Element && node.hasAttribute("data-cart-flight")) w.__flights += 1;
      }).observe(document.body, { childList: true });
    });
    await addAshby42(page);
    await expect(page.locator("[data-cart-badge]")).toHaveText("1");
    await expect(drawer(page)).toHaveAttribute("data-open", "true");
    expect(await page.evaluate(() => (window as unknown as { __flights: number }).__flights)).toBe(0);
    const panel = page.locator("#cart-drawer");
    expect(await panel.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    expect(await panel.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
    expect(await drawerLines(page).first().evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await page.locator("[data-cart-drawer]").getByRole("link", { name: "Checkout" }).click();
    await expect(page).toHaveURL(/step=contact$/);
    await page.locator("#checkout-email").fill("sample@example.com");
    await page.getByRole("button", { name: "Continue to delivery" }).click();
    expect(await page.locator("[data-checkout-step]").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });
});

test.describe("accessibility and layout", () => {
  // One test per page state: six loads plus axe in one test needed 35 to 45 s
  // on a 4-core machine, past the 30 s test budget (it timed out on main too).
  for (const width of [390, 1440]) {
    for (const state of states) {
      test(`axe finds 0 violations at ${width}: ${state.name}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await state.open(page);
        expect(await axe(page)).toEqual([]);
      });
    }
  }

  for (const width of widths) {
    for (const state of states) {
      test(`no horizontal overflow at ${width}: ${state.name}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await state.open(page);
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
        if (state.name.startsWith("checkout") && width < 1024) {
          await page.locator("[data-checkout-summary] button").click();
          expect(await horizontalOverflow(page), "summary open").toBeLessThanOrEqual(0);
        }
      });
    }
  }

  for (const size of clsSizes.filter((s) => s.width < 1024)) {
    for (const path of ["/cart", "/checkout"]) {
      test(`layout shift is 0 on ${path} at ${size.width} (load and full scroll)`, async ({ page }) => {
        await page.setViewportSize(size);
        await seed(page, { cart: [line("ashby", "stone", "42"), line("ellis", "sand", "42")] });
        await traceShifts(page);
        await page.goto(path, { waitUntil: "networkidle" });
        await startCls(page);
        await page.evaluate(() => document.fonts.ready);
        await scrollThrough(page);
        expect(await readCls(page), await readShifts(page)).toBe(0);
      });
    }
  }
});
