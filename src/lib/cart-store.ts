"use client";
/**
 * The cart, stored in the browser (no orders, no payment: concept store), with
 * the in-memory fallback from src/lib/storage.ts when storage is blocked.
 *
 * Phase 3 added lines from the product page; Phase 4 adds quantity changes
 * (1 to 10), remove, clear, and the check against the catalogue on load
 * (sanitizeCart, run by src/components/cart/CartProvider.tsx). The maths and
 * the lookups live in src/lib/cart.ts.
 */
import type { Money } from "@/types";
import { clampQuantity, MAX_QUANTITY, sanitizeLines, type CartLine, type CatalogueIndex } from "./cart";
import { createLocalStore } from "./storage";

export type { CartLine } from "./cart";

export const CART_STORAGE_KEY = "halden:cart";

function isMoney(value: unknown): value is Money {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Money).amount === "string" &&
    typeof (value as Money).currencyCode === "string"
  );
}

function isLine(line: unknown): line is CartLine {
  if (typeof line !== "object" || line === null) return false;
  const item = line as CartLine;
  return (
    typeof item.variantId === "string" &&
    typeof item.handle === "string" &&
    typeof item.colour === "string" &&
    typeof item.size === "string" &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    isMoney(item.unitPrice)
  );
}

/** A stored cart is an array of well-formed lines; any other shape reads as an empty bag. */
function isCart(value: unknown): value is CartLine[] {
  return Array.isArray(value) && value.every(isLine);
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

const addedEvents = typeof window === "undefined" ? null : new EventTarget();

/**
 * Adds one pair (or `quantity`); the same variant again raises its quantity,
 * up to MAX_QUANTITY. Returns the line's quantity after the add.
 */
export function addToCart(line: Omit<CartLine, "quantity">, quantity = 1): number {
  let result = 0;
  cartStore.set((lines) => {
    const existing = lines.find((item) => item.variantId === line.variantId);
    result = clampQuantity((existing?.quantity ?? 0) + quantity);
    if (!existing) return [...lines, { ...line, quantity: result }];
    return lines.map((item) => (item === existing ? { ...item, quantity: result } : item));
  });
  addedEvents?.dispatchEvent(new Event("added"));
  return result;
}

/** Sets a line's quantity, kept within 1 to 10. */
export function setQuantity(variantId: string, quantity: number) {
  const next = clampQuantity(quantity);
  cartStore.set((lines) =>
    lines.some((line) => line.variantId === variantId && line.quantity !== next)
      ? lines.map((line) => (line.variantId === variantId ? { ...line, quantity: next } : line))
      : lines,
  );
}

export function removeLine(variantId: string) {
  cartStore.set((lines) => lines.filter((line) => line.variantId !== variantId));
}

export function clearCart() {
  cartStore.set(EMPTY);
}

/**
 * On load: unknown variants are dropped silently, quantities kept within
 * 1 to 10 and repeats merged. Sold-out variants stay (shown as unavailable).
 * Writes only when something changed.
 */
export function sanitizeCart(index: CatalogueIndex) {
  const lines = cartStore.get();
  const next = sanitizeLines(lines, index);
  if (next !== lines) cartStore.set([...next]);
}

export { MAX_QUANTITY };

/** Called after every add (the header comes back into view). Returns an unsubscribe function. */
export function onCartAdded(listener: () => void): () => void {
  addedEvents?.addEventListener("added", listener);
  return () => addedEvents?.removeEventListener("added", listener);
}
