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
