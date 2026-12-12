/**
 * Every handle that has a page, as plain string lists. Kept free of other
 * imports so the proxy (src/proxy.ts) can check a URL without loading the
 * catalogue. The type checks below fail the build if a handle is added to the
 * types but not here.
 */
import type { CollectionHandle, CollectionPageHandle, ProductHandle } from "@/types";

export const collectionHandles = ["court", "loafer", "cork"] as const satisfies readonly CollectionHandle[];

/** The collection pages, in nav order of the three collections, then "all". */
export const collectionPageHandles = [...collectionHandles, "all"] as const satisfies readonly CollectionPageHandle[];

export const productHandles = [
  "ashby",
  "calder",
  "merrow",
  "ellis",
  "soren",
  "quay",
  "marlo",
  "tobin",
] as const satisfies readonly ProductHandle[];

type AssertNever<T extends never> = T;
/** Compile-time check: no collection handle is missing from the list. */
export type CollectionHandlesComplete = AssertNever<Exclude<CollectionHandle, (typeof collectionHandles)[number]>>;
/** Compile-time check: no product handle is missing from the list. */
export type ProductHandlesComplete = AssertNever<Exclude<ProductHandle, (typeof productHandles)[number]>>;

export function isCollectionPageHandle(value: string): value is CollectionPageHandle {
  return (collectionPageHandles as readonly string[]).includes(value);
}

export function isProductHandle(value: string): value is ProductHandle {
  return (productHandles as readonly string[]).includes(value);
}
