"use client";
/**
 * Recently viewed products, stored in the browser with the in-memory fallback
 * from src/lib/storage.ts. Newest first; the product page records itself on
 * load and shows the others (at most RECENTLY_VIEWED_MAX).
 */
import type { ProductHandle } from "@/types";
import { createLocalStore } from "./storage";

export const RECENTLY_VIEWED_STORAGE_KEY = "halden:recently-viewed";

/** Shown at most, not counting the product on screen. */
export const RECENTLY_VIEWED_MAX = 6;

function isHandleList(value: unknown): value is ProductHandle[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

const NONE: ProductHandle[] = [];

export const recentlyViewedStore = createLocalStore<ProductHandle[]>(RECENTLY_VIEWED_STORAGE_KEY, NONE, isHandleList);

/** Moves the handle to the front (kept: the current one plus the six before it). */
export function recordView(handle: ProductHandle) {
  recentlyViewedStore.set((list) => {
    if (list[0] === handle) return list;
    return [handle, ...list.filter((item) => item !== handle)].slice(0, RECENTLY_VIEWED_MAX + 1);
  });
}
