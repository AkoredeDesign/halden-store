"use client";
/**
 * The search overlay's product index, loaded on first need (Phase 6b): when
 * the search link is hovered or focused, or the overlay opens (also by the
 * "/" shortcut). One request for the whole visit; a failed load is tried again
 * on the next opening. Only the static index file is requested: the query is
 * never sent anywhere.
 */
import { useSyncExternalStore } from "react";
import type { SearchItem } from "./search";

export const SEARCH_INDEX_URL = "/search-index.json";

export type SearchIndexStatus = "idle" | "loading" | "ready" | "error";

interface SearchIndexState {
  status: SearchIndexStatus;
  items: readonly SearchItem[];
}

const IDLE: SearchIndexState = { status: "idle", items: [] };
let state: SearchIndexState = IDLE;
const listeners = new Set<() => void>();

function set(next: SearchIndexState) {
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Starts loading the index unless it is loading or loaded already. */
export function loadSearchIndex() {
  if (state.status === "loading" || state.status === "ready") return;
  set({ status: "loading", items: [] });
  fetch(SEARCH_INDEX_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`search index: ${response.status}`);
      return response.json() as Promise<SearchItem[]>;
    })
    .then((items) => set({ status: "ready", items }))
    .catch(() => set({ status: "error", items: [] }));
}

export function useSearchIndex(): SearchIndexState {
  return useSyncExternalStore(subscribe, () => state, () => IDLE);
}
