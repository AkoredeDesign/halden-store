"use client";
/**
 * Gives the bag its catalogue (built on the server, src/lib/cart-catalogue.ts)
 * and checks the stored lines against it once on load: unknown variants are
 * dropped silently, quantities kept within 1 to 10 (src/lib/cart-store.ts).
 * Sold-out variants stay, marked unavailable by useCart(). Stored favourites
 * are checked the same way (src/lib/favourites-store.ts).
 */
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { cartTotals, indexCatalogue, resolveCart, type CartCatalogue, type CatalogueIndex, type ShippingMethod } from "@/lib/cart";
import { cartStore, sanitizeCart } from "@/lib/cart-store";
import { sanitizeFavourites } from "@/lib/favourites-store";

const CatalogueContext = createContext<CatalogueIndex>(new Map());

export function CartProvider({ catalogue, children }: { catalogue: CartCatalogue; children: ReactNode }) {
  const index = useMemo(() => indexCatalogue(catalogue), [catalogue]);
  useEffect(() => {
    sanitizeCart(index);
    // Favourites are checked against the same catalogue (Phase 6b): unknown products dropped silently.
    sanitizeFavourites(index);
  }, [index]);
  return <CatalogueContext value={index}>{children}</CatalogueContext>;
}

export function useCatalogueIndex(): CatalogueIndex {
  return useContext(CatalogueContext);
}

/** The bag as shown: resolved lines and totals (empty on the server and before hydration). */
export function useCart(method: ShippingMethod = "standard") {
  const index = useCatalogueIndex();
  const lines = cartStore.useValue();
  return useMemo(() => {
    const items = resolveCart(lines, index);
    return { items, totals: cartTotals(items, method) };
  }, [lines, index, method]);
}
