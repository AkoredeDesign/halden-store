"use client";
/**
 * Favourites, stored in the browser with an in-memory fallback. Phase 1 only
 * toggles and remembers them (the heart on product cards); the favourites list
 * page comes in Phase 6 and reads this same store and key.
 */
import type { ProductHandle } from "@/types";
import { createLocalStore } from "./storage";

export const FAVOURITES_STORAGE_KEY = "halden:favourites";

function isHandleList(value: unknown): value is ProductHandle[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

const NONE: ProductHandle[] = [];

export const favouritesStore = createLocalStore<ProductHandle[]>(FAVOURITES_STORAGE_KEY, NONE, isHandleList);

export function toggleFavourite(handle: ProductHandle) {
  favouritesStore.set((list) => (list.includes(handle) ? list.filter((item) => item !== handle) : [...list, handle]));
}

/** False on the server and before hydration; the stored value right after. */
export function useIsFavourite(handle: ProductHandle): boolean {
  return favouritesStore.useValue().includes(handle);
}
