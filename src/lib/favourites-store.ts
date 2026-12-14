"use client";
/**
 * Favourites (Phase 6b), stored in the browser with the in-memory fallback
 * from src/lib/storage.ts, the same pattern as the bag. Each entry holds a
 * product handle and the colour that was showing when it was saved, nothing
 * else. NOTHING IS SENT ANYWHERE: no request, no account, no analytics; the
 * list lives in this browser's localStorage only (see README).
 *
 * Phase 1 stored plain handles; those still load (shown in the primary
 * colour). Unknown products or colours are dropped or corrected silently on
 * load (sanitizeFavourites, run by the CartProvider with the catalogue).
 */
import { useMemo, useSyncExternalStore } from "react";
import { variantIdFor, type CatalogueIndex } from "./cart";
import { createLocalStore } from "./storage";
import type { ColourHandle, ProductHandle } from "@/types";

export const FAVOURITES_STORAGE_KEY = "halden:favourites";

export interface FavouriteItem {
  handle: ProductHandle;
  /** The saved colour; "" for a Phase 1 entry (shown in the primary colour). */
  colour: ColourHandle | "";
}

type StoredEntry = string | { handle: string; colour: string };

function isEntryList(value: unknown): value is StoredEntry[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === "string" ||
        (typeof item === "object" && item !== null && typeof item.handle === "string" && typeof item.colour === "string"),
    )
  );
}

const NONE: StoredEntry[] = [];
const COLOURS: readonly ColourHandle[] = ["stone", "sand", "espresso"];

export const favouritesStore = createLocalStore<StoredEntry[]>(FAVOURITES_STORAGE_KEY, NONE, isEntryList);

function toItems(list: readonly StoredEntry[]): FavouriteItem[] {
  const seen = new Set<string>();
  const items: FavouriteItem[] = [];
  for (const entry of list) {
    const item = (typeof entry === "string" ? { handle: entry, colour: "" } : entry) as FavouriteItem;
    if (seen.has(item.handle)) continue;
    seen.add(item.handle);
    items.push({ handle: item.handle, colour: item.colour });
  }
  return items;
}

/** Saved favourites, oldest first. Empty on the server and before hydration. */
export function useFavourites(): FavouriteItem[] {
  const raw = favouritesStore.useValue();
  return useMemo(() => toItems(raw), [raw]);
}

export function useIsFavourite(handle: ProductHandle): boolean {
  return useFavourites().some((item) => item.handle === handle);
}

export function useFavouritesCount(): number {
  return useFavourites().length;
}

/** Adds the product in this colour, or removes it (any colour). Returns true when it is now saved. */
export function toggleFavourite(handle: ProductHandle, colour: ColourHandle): boolean {
  const items = toItems(favouritesStore.get());
  const saved = items.some((item) => item.handle === handle);
  favouritesStore.set(saved ? items.filter((item) => item.handle !== handle) : [...items, { handle, colour }]);
  announceFavourite(saved ? "Removed from favourites" : "Added to favourites");
  return !saved;
}

export function removeFavourite(handle: ProductHandle) {
  const items = toItems(favouritesStore.get());
  if (!items.some((item) => item.handle === handle)) return;
  favouritesStore.set(items.filter((item) => item.handle !== handle));
  announceFavourite("Removed from favourites");
}

/**
 * Drops products the catalogue does not know, and resets an unknown or
 * missing colour to the product's first colour. Writes only if something changed.
 */
export function sanitizeFavourites(index: CatalogueIndex) {
  const raw = favouritesStore.get();
  const clean: FavouriteItem[] = [];
  for (const item of toItems(raw)) {
    const any = COLOURS.map((colour) => index.get(variantIdFor(item.handle, colour, "40"))).find(Boolean);
    if (!any) continue;
    const known = item.colour !== "" && index.has(variantIdFor(item.handle, item.colour, "40"));
    clean.push({ handle: item.handle, colour: known ? item.colour : any.product.colours[0].handle });
  }
  if (JSON.stringify(clean) !== JSON.stringify(raw)) favouritesStore.set(clean);
}

// One polite message for every heart on the page (rendered once, by FavouritesAnnouncer).
let message = "";
const listeners = new Set<() => void>();

function announceFavourite(text: string) {
  // The same message twice gains or drops a no-break space, so it is read again.
  message = message === text ? `${text} ` : text;
  for (const listener of listeners) listener();
}

export function useFavouritesMessage(): string {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => message,
    () => "",
  );
}
