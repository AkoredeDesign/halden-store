import type { Money } from "@/types";

/** Store rules from the brief ("Store rules in the data"). */

/** Orders at or above this subtotal ship free. */
export const FREE_SHIPPING_THRESHOLD: Money = { amount: "200.00", currencyCode: "USD" };

/** Return window, in days. */
export const RETURN_WINDOW_DAYS = 30;

/** A different size can be exchanged at no cost. */
export const FREE_SIZE_EXCHANGE = true;

export const storePolicies = {
  shipping: "Free shipping on orders over $200.",
  returns: "30-day returns.",
  exchange: "Free size exchange.",
} as const;

/** Concept-store notice (footer and the last checkout step, from Phase 1 on). */
export const CONCEPT_NOTICE = "Concept store by Ecom Elevate, no real orders";

/** The same notice as two sentences, as shown in the footer and the phone menu (Phase 1 wording). */
export const CONCEPT_NOTICE_SENTENCES = "Concept store by Ecom Elevate. No real orders.";

const freeShippingDollars = Number.parseFloat(FREE_SHIPPING_THRESHOLD.amount);

/** The three glass chips on the home hero, built from the store rules above. */
export const heroChips: readonly string[] = [
  `Free returns for ${RETURN_WINDOW_DAYS} days`,
  ...(FREE_SIZE_EXCHANGE ? ["Free size exchange"] : []),
  "Fit notes on every pair",
];

export type PromiseIcon = "shipping" | "returns" | "exchange" | "care";

/** The promises row on the home page, built from the store rules above. */
export const storePromises: readonly { icon: PromiseIcon; title: string; text: string }[] = [
  {
    icon: "shipping",
    title: `Free shipping over $${freeShippingDollars}`,
    text: `Orders of $${freeShippingDollars} or more ship at no cost.`,
  },
  {
    icon: "returns",
    title: `${RETURN_WINDOW_DAYS}-day returns`,
    text: `Send unworn pairs back within ${RETURN_WINDOW_DAYS} days.`,
  },
  ...(FREE_SIZE_EXCHANGE
    ? [{ icon: "exchange" as const, title: "Free size exchange", text: "Swap for another size at no cost." }]
    : []),
  {
    icon: "care",
    title: "Suede care guide",
    text: "How to brush, protect and dry suede, on every product page.",
  },
];
