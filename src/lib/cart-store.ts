"use client";
/**
 * The cart, stored in the browser (no orders, no payment: concept store).
 * Phase 1 only reads the count for the header badge. Phase 4 adds add, remove,
 * quantity and the drawer on top of this same store and key.
 */
import { createLocalStore } from "./storage";

export interface CartLine {
  /** Shopify-shaped variant id, e.g. gid://halden/ProductVariant/ashby-stone-42 */
  variantId: string;
  quantity: number;
}

export const CART_STORAGE_KEY = "halden:cart";

function isCart(value: unknown): value is CartLine[] {
  return (
    Array.isArray(value) &&
    value.every(
      (line) =>
        typeof line === "object" &&
        line !== null &&
        typeof (line as CartLine).variantId === "string" &&
        Number.isInteger((line as CartLine).quantity) &&
        (line as CartLine).quantity > 0,
    )
  );
}

const EMPTY: CartLine[] = [];

export const cartStore = createLocalStore<CartLine[]>(CART_STORAGE_KEY, EMPTY, isCart);

export function cartCount(lines: readonly CartLine[]): number {
  return lines.reduce((total, line) => total + line.quantity, 0);
}

/** Total quantity in the bag. 0 on the server and before hydration. */
export function useCartCount(): number {
  return cartCount(cartStore.useValue());
}
