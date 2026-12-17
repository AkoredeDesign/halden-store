import type { Money } from "@/types";

/** Store rules from the brief ("Store rules in the data"). */

/** Orders at or above this subtotal ship free. */
export const FREE_SHIPPING_THRESHOLD: Money = { amount: "200.00", currencyCode: "USD" };

/**
 * Sample shipping rates (concept store, nothing ships). Standard is free at or
 * above FREE_SHIPPING_THRESHOLD, otherwise this flat rate; Express is always
 * its own rate.
 */
export const STANDARD_SHIPPING_RATE: Money = { amount: "12.00", currencyCode: "USD" };
export const EXPRESS_SHIPPING_RATE: Money = { amount: "25.00", currencyCode: "USD" };

/**
 * Sample delivery estimates per shipping method (concept store: nothing
 * ships). Shown on /shipping-returns, always labelled as samples.
 */
export const DELIVERY_ESTIMATES = {
  standard: "3 to 5 working days",
  express: "1 to 2 working days",
} as const;

/** Taxes are never calculated. Said once on the cart, the drawer and the checkout summary. */
export const TAX_NOTE = "Taxes are not calculated in this concept store.";

/** Shown on every checkout step, with CONCEPT_NOTICE. */
export const CHECKOUT_NOTE =
  "This is a concept store. No payment is taken and no order is placed. Please do not enter real personal details.";

/** Return window, in days. */
export const RETURN_WINDOW_DAYS = 30;

/** A different size can be exchanged at no cost. */
export const FREE_SIZE_EXCHANGE = true;

export const storePolicies = {
  shipping: "Free shipping on orders over $200.",
  returns: "30-day returns.",
  exchange: "Free size exchange.",
} as const;

/** Concept-store notice: footer, phone menu and the last checkout step. Use this exact wording everywhere. */
export const CONCEPT_NOTICE = "Concept store by Ecom Elevate. No real orders.";

const freeShippingDollars = Number.parseFloat(FREE_SHIPPING_THRESHOLD.amount);

export type PromiseId = "shipping" | "returns" | "exchange" | "care";

export interface StorePromise {
  id: PromiseId;
  title: string;
  text: string;
  /** Where to read more, when a page covers it. */
  link?: { href: string; label: string };
}

/** The promise strip on the home page (a typographic row, Phase 7b), built from the store rules above. */
export const storePromises: readonly StorePromise[] = [
  {
    id: "shipping",
    title: `Free shipping over $${freeShippingDollars}`,
    text: `Orders of $${freeShippingDollars} or more ship at no cost.`,
  },
  {
    id: "returns",
    title: `${RETURN_WINDOW_DAYS}-day returns`,
    text: `Send unworn pairs back within ${RETURN_WINDOW_DAYS} days.`,
    link: { href: "/shipping-returns", label: "Returns policy" },
  },
  ...(FREE_SIZE_EXCHANGE
    ? [
        {
          id: "exchange" as const,
          title: "Free size exchange",
          text: "Swap for another size at no cost.",
          link: { href: "/size-guide", label: "Find your size" },
        },
      ]
    : []),
  {
    id: "care",
    title: "Suede care guide",
    text: "How to brush, protect and dry suede.",
    link: { href: "/care", label: "Read the care guide" },
  },
];
