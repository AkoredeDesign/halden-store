import type { Page } from "@playwright/test";

/**
 * The key screenshots for a phase: at most 6 files in docs/screenshots/<phase>/,
 * each at 390 or 1440. Edit the list for the phase being reviewed (the pages
 * it changed). A shot may seed browser storage and act on the page first.
 * Phase 4: the drawer, the cart, each checkout step on a phone, the confirmation.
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

const cart = {
  "halden:cart": [
    {
      variantId: "gid://halden/ProductVariant/ashby-stone-42",
      handle: "ashby",
      colour: "stone",
      size: "42",
      quantity: 1,
      unitPrice: { amount: "129.00", currencyCode: "USD" },
    },
    {
      variantId: "gid://halden/ProductVariant/marlo-sand-43",
      handle: "marlo",
      colour: "sand",
      size: "43",
      quantity: 1,
      unitPrice: { amount: "109.00", currencyCode: "USD" },
    },
  ],
};

const details = {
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

export const SHOTS: readonly Shot[] = [
  {
    name: "drawer-open",
    path: "/products/ashby",
    size: "desktop",
    storage: { local: cart },
    act: async (page) => {
      await page.locator("[data-cart-target]").click();
      await page.waitForSelector('[data-cart-drawer][data-open="true"]');
    },
  },
  { name: "cart", path: "/cart", size: "desktop", storage: { local: cart } },
  { name: "checkout-contact", path: "/checkout?step=contact", size: "phone", storage: { local: cart } },
  { name: "checkout-delivery", path: "/checkout?step=delivery", size: "phone", storage: { local: cart, session: { "halden:checkout": details } } },
  { name: "checkout-review", path: "/checkout?step=review", size: "phone", storage: { local: cart, session: { "halden:checkout": details } } },
  {
    name: "confirmation",
    path: "/checkout?step=review",
    size: "phone",
    storage: { local: cart, session: { "halden:checkout": details } },
    act: async (page) => {
      await page.getByRole("button", { name: "Place concept order" }).click();
      await page.waitForSelector("[data-confirmation]");
    },
  },
];

export const MAX_SHOTS = 6;
