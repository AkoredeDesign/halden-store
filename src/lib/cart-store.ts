"use client";
/**
 * The cart, stored in the browser (no orders, no payment: concept store), with
 * the in-memory fallback from src/lib/storage.ts when storage is blocked.
 * Phase 3 adds lines from the product page (variant, colour, size, quantity,
 * unit price; repeat adds raise the quantity). Phase 4 adds remove, quantity
 * changes and the drawer on top of this same store and key.
 */
import type { ColourHandle, EuSize, Money, ProductHandle } from "@/types";
import { createLocalStore } from "./storage";

export interface CartLine {
  /** Shopify-shaped variant id, e.g. gid://halden/ProductVariant/ashby-stone-42 */
  variantId: string;
  handle: ProductHandle;
  colour: ColourHandle;
  size: EuSize;
  quantity: number;
  /** Price of one pair when it was added. */
  unitPrice: Money;
}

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

/** Adds one pair (or `quantity`); the same variant again raises its quantity. */
export function addToCart(line: Omit<CartLine, "quantity">, quantity = 1) {
  cartStore.set((lines) => {
    const existing = lines.find((item) => item.variantId === line.variantId);
    if (!existing) return [...lines, { ...line, quantity }];
    return lines.map((item) => (item === existing ? { ...item, quantity: item.quantity + quantity } : item));
  });
  addedEvents?.dispatchEvent(new Event("added"));
}

/** Called after every add (the header badge bounces once). Returns an unsubscribe function. */
export function onCartAdded(listener: () => void): () => void {
  addedEvents?.addEventListener("added", listener);
  return () => addedEvents?.removeEventListener("added", listener);
}
