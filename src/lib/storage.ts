"use client";
/**
 * Browser storage with safe fallbacks (brief: "stored in the browser, with safe
 * fallbacks if storage is blocked"). If localStorage throws (private mode,
 * blocked cookies, quota), values live in memory for the visit instead.
 *
 * createLocalStore gives a tiny external store for useSyncExternalStore: the
 * server snapshot is always the fallback value, so server HTML and the first
 * client render match, and the stored value arrives right after hydration.
 * Stores also follow changes made in other tabs (the "storage" event).
 */
import { useSyncExternalStore } from "react";

const memory = new Map<string, string>();

function storage(): Storage | null {
  try {
    const probe = "__halden_probe__";
    window.localStorage.setItem(probe, probe);
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  const store = storage();
  if (!store) return memory.get(key) ?? null;
  try {
    return store.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

export function writeItem(key: string, value: string) {
  memory.set(key, value);
  try {
    storage()?.setItem(key, value);
  } catch {
    // Storage blocked or full: the in-memory copy keeps the visit working.
  }
}

export interface LocalStore<T> {
  get: () => T;
  set: (next: T | ((previous: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
  useValue: () => T;
}

export function createLocalStore<T>(key: string, fallback: T, isValid: (value: unknown) => value is T): LocalStore<T> {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined;
  let cachedValue: T = fallback;

  function get(): T {
    const raw = readItem(key);
    if (raw === cachedRaw) return cachedValue;
    cachedRaw = raw;
    try {
      const parsed: unknown = raw === null ? fallback : JSON.parse(raw);
      cachedValue = isValid(parsed) ? parsed : fallback;
    } catch {
      cachedValue = fallback;
    }
    return cachedValue;
  }

  function emit() {
    for (const listener of listeners) listener();
  }

  function set(next: T | ((previous: T) => T)) {
    const value = typeof next === "function" ? (next as (previous: T) => T)(get()) : next;
    writeItem(key, JSON.stringify(value));
    emit();
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  function useValue(): T {
    return useSyncExternalStore(subscribe, get, () => fallback);
  }

  return { get, set, subscribe, useValue };
}
