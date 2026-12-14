"use client";
/**
 * Search overlay state (Phase 6b): open or closed, and the control that
 * opened it (focus goes back there on close). Shared by the header button,
 * the "/" shortcut and the overlay itself. Recent searches are kept in
 * sessionStorage only (this tab, this visit), at most RECENT_SEARCHES_MAX.
 */
import { useSyncExternalStore } from "react";

let open = false;
let opener: HTMLElement | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function openSearch(from: HTMLElement | null) {
  opener = from;
  open = true;
  emit();
}

export function closeSearch() {
  if (!open) return;
  open = false;
  emit();
}

export function searchOpener(): HTMLElement | null {
  return opener;
}

export function useSearchOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => open,
    () => false,
  );
}

export const RECENT_SEARCHES_KEY = "halden:recent-searches";
export const RECENT_SEARCHES_MAX = 5;

export function readRecentSearches(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.sessionStorage.getItem(RECENT_SEARCHES_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").slice(0, RECENT_SEARCHES_MAX) : [];
  } catch {
    return [];
  }
}

function writeRecentSearches(list: readonly string[]) {
  try {
    if (list.length) window.sessionStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
    else window.sessionStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Storage blocked: recent searches are simply not kept.
  }
}

/** Puts the query first (case-insensitive duplicates removed), keeps five. */
export function rememberSearch(query: string): string[] {
  const q = query.trim();
  if (!q) return readRecentSearches();
  const next = [q, ...readRecentSearches().filter((item) => item.toLowerCase() !== q.toLowerCase())].slice(0, RECENT_SEARCHES_MAX);
  writeRecentSearches(next);
  return next;
}

export function clearRecentSearches() {
  writeRecentSearches([]);
}
