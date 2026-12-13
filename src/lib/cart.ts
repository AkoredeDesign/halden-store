/**
 * Cart maths and lookups, with no browser APIs, so the server, the browser
 * and the tests share one source (Phase 4). The stored lines live in
 * src/lib/cart-store.ts; this file turns them into what the bag shows.
 *
 * - Money is worked in whole cents, never in floating dollars.
 * - Lines are checked against a compact catalogue (CartCatalogue, built on the
 *   server by src/lib/cart-catalogue.ts): unknown variants are dropped, and
 *   sold-out variants stay in the bag marked unavailable, outside every total.
 * - The price shown is the catalogue's current price, not the stored one.
 * - Shipping: Standard is free at or above the threshold, otherwise the flat
 *   sample rate; Express is its own sample rate. No taxes are calculated.
 */
import { EXPRESS_SHIPPING_RATE, FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_RATE } from "@/data/store";
import { euSizes } from "@/data/sizes";
import type { ColourHandle, ColourName, CurrencyCode, EuSize, Money, ProductHandle } from "@/types";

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

/** Quantity per line: the stepper runs from MIN to MAX. */
export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 10;

export function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return MIN_QUANTITY;
  return Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, Math.round(quantity)));
}

export interface CatalogueColour {
  handle: ColourHandle;
  name: ColourName;
  /** The side view of this colour (real file or placeholder). */
  image: { src: string; width: number; height: number };
}

export interface CatalogueProduct {
  handle: ProductHandle;
  title: string;
  price: Money;
  colours: readonly CatalogueColour[];
  /** Sold-out variant ids. */
  soldOut: readonly string[];
}

/** The slice of the catalogue the bag needs, sent once with the layout. */
export type CartCatalogue = readonly CatalogueProduct[];

export function variantIdFor(handle: ProductHandle, colour: ColourHandle, size: EuSize): string {
  return `gid://halden/ProductVariant/${handle}-${colour}-${size}`;
}

export interface CatalogueVariant {
  product: CatalogueProduct;
  colour: CatalogueColour;
  size: EuSize;
  available: boolean;
}

export type CatalogueIndex = ReadonlyMap<string, CatalogueVariant>;

/** Every variant by id. */
export function indexCatalogue(catalogue: CartCatalogue): CatalogueIndex {
  const index = new Map<string, CatalogueVariant>();
  for (const product of catalogue) {
    const soldOut = new Set(product.soldOut);
    for (const colour of product.colours) {
      for (const size of euSizes) {
        const id = variantIdFor(product.handle, colour.handle, size);
        index.set(id, { product, colour, size, available: !soldOut.has(id) });
      }
    }
  }
  return index;
}

/**
 * Stored lines checked against the catalogue: unknown variants dropped,
 * quantities kept within 1 to 10, repeated variants merged, and handle,
 * colour and size taken from the catalogue. Returns the same array when
 * nothing changed, so the store is only written when it must be.
 */
export function sanitizeLines(lines: readonly CartLine[], index: CatalogueIndex): readonly CartLine[] {
  const merged = new Map<string, CartLine>();
  for (const line of lines) {
    const variant = index.get(line.variantId);
    if (!variant) continue;
    const previous = merged.get(line.variantId);
    merged.set(line.variantId, {
      variantId: line.variantId,
      handle: variant.product.handle,
      colour: variant.colour.handle,
      size: variant.size,
      quantity: clampQuantity((previous?.quantity ?? 0) + line.quantity),
      unitPrice: line.unitPrice,
    });
  }
  const next = [...merged.values()];
  const same =
    next.length === lines.length &&
    next.every((line, i) => {
      const old = lines[i];
      return (
        old.variantId === line.variantId &&
        old.quantity === line.quantity &&
        old.handle === line.handle &&
        old.colour === line.colour &&
        old.size === line.size
      );
    });
  return same ? lines : next;
}

export interface CartItem {
  line: CartLine;
  title: string;
  colourName: ColourName;
  size: EuSize;
  image: CatalogueColour["image"];
  href: string;
  /** False when the variant is sold out: shown with a message, left out of every total. */
  available: boolean;
  unitCents: number;
  lineCents: number;
}

/** Lines as the bag shows them. Unknown variants are left out. */
export function resolveCart(lines: readonly CartLine[], index: CatalogueIndex): CartItem[] {
  return lines.flatMap((line) => {
    const variant = index.get(line.variantId);
    if (!variant) return [];
    const unitCents = toCents(variant.product.price);
    return [
      {
        line,
        title: variant.product.title,
        colourName: variant.colour.name,
        size: variant.size,
        image: variant.colour.image,
        href: `/products/${variant.product.handle}?colour=${variant.colour.handle}`,
        available: variant.available,
        unitCents,
        lineCents: unitCents * line.quantity,
      },
    ];
  });
}

export type ShippingMethod = "standard" | "express";

export const SHIPPING_METHODS: readonly ShippingMethod[] = ["standard", "express"];

export function isShippingMethod(value: unknown): value is ShippingMethod {
  return value === "standard" || value === "express";
}

export const FREE_SHIPPING_CENTS = toCents(FREE_SHIPPING_THRESHOLD);

/** Shipping for a subtotal (0 when nothing can be ordered). */
export function shippingCents(subtotalCents: number, method: ShippingMethod = "standard"): number {
  if (subtotalCents <= 0) return 0;
  if (method === "express") return toCents(EXPRESS_SHIPPING_RATE);
  return subtotalCents >= FREE_SHIPPING_CENTS ? 0 : toCents(STANDARD_SHIPPING_RATE);
}

export interface CartTotals {
  /** Every pair in the bag, sold-out ones included (the header badge). */
  count: number;
  /** Pairs that can be ordered. */
  availableCount: number;
  /** True when at least one line is sold out. */
  hasUnavailable: boolean;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  /** Left to spend for free Standard shipping (0 once reached). */
  freeShippingRemainingCents: number;
  /** 0 to 1: how far the subtotal is towards free shipping. */
  freeShippingProgress: number;
}

export function cartTotals(items: readonly CartItem[], method: ShippingMethod = "standard"): CartTotals {
  let count = 0;
  let availableCount = 0;
  let subtotal = 0;
  for (const item of items) {
    count += item.line.quantity;
    if (!item.available) continue;
    availableCount += item.line.quantity;
    subtotal += item.lineCents;
  }
  const shipping = shippingCents(subtotal, method);
  return {
    count,
    availableCount,
    hasUnavailable: items.some((item) => !item.available),
    subtotalCents: subtotal,
    shippingCents: shipping,
    totalCents: subtotal + shipping,
    freeShippingRemainingCents: Math.max(0, FREE_SHIPPING_CENTS - subtotal),
    freeShippingProgress: Math.min(1, subtotal / FREE_SHIPPING_CENTS),
  };
}

export function toCents(money: Money): number {
  return Math.round(Number.parseFloat(money.amount) * 100);
}

export function fromCents(cents: number, currencyCode: CurrencyCode = "USD"): Money {
  return { amount: (cents / 100).toFixed(2), currencyCode };
}
