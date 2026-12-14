"use client";
/**
 * Review state kept in THIS TAB's sessionStorage only (never localStorage,
 * never a cookie, never a request): the visitor's "Helpful" votes and their
 * own sample reviews. The browser drops both when the tab closes. If
 * sessionStorage is blocked, they live in memory for the visit.
 *
 * Nothing here is sent anywhere, and nothing changes the sample data or the
 * averages: an own review is shown at the top of the list with a "Your sample
 * review" tag, and a vote adds one to that review's count in this tab only.
 */
import { useSyncExternalStore } from "react";
import type { EuSize, ProductHandle, Review, ReviewFit, ReviewRating } from "@/types";

export const HELPFUL_KEY = "halden:review-helpful";
export const OWN_REVIEWS_KEY = "halden:own-reviews";

const memory = new Map<string, string>();

function session(): Storage | null {
  try {
    const store = window.sessionStorage;
    const probe = "__halden_probe__";
    store.setItem(probe, probe);
    store.removeItem(probe);
    return store;
  } catch {
    return null;
  }
}

function readRaw(key: string): string | null {
  try {
    return session()?.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

function writeRaw(key: string, raw: string) {
  memory.set(key, raw);
  try {
    session()?.setItem(key, raw);
  } catch {
    // Blocked or full: the in-memory copy keeps the visit working.
  }
}

function createSessionStore<T>(key: string, fallback: T, isValid: (value: unknown) => value is T) {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined;
  let cached = fallback;

  const get = (): T => {
    const raw = readRaw(key);
    if (raw === cachedRaw) return cached;
    cachedRaw = raw;
    try {
      const parsed: unknown = raw === null ? fallback : JSON.parse(raw);
      cached = isValid(parsed) ? parsed : fallback;
    } catch {
      cached = fallback;
    }
    return cached;
  };

  const set = (update: (previous: T) => T) => {
    writeRaw(key, JSON.stringify(update(get())));
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  // Server and hydration: the fallback, so the HTML and the first render match.
  const useValue = () => useSyncExternalStore(subscribe, get, () => fallback);

  return { get, set, useValue };
}

const isStringList = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === "string");

const helpfulStore = createSessionStore<string[]>(HELPFUL_KEY, [], isStringList);

/** Review ids this tab has marked helpful. */
export const useHelpfulVotes = helpfulStore.useValue;

/** Marks a review helpful once per session; a second press does nothing. */
export function voteHelpful(id: string) {
  helpfulStore.set((ids) => (ids.includes(id) ? ids : [...ids, id]));
}

/** What the form collects. */
export interface ReviewDraft {
  rating: ReviewRating | null;
  fit: ReviewFit | null;
  size: EuSize | null;
  title: string;
  body: string;
  name: string;
}

const isOwnReview = (value: unknown): value is Review => {
  if (!value || typeof value !== "object") return false;
  const review = value as Partial<Review>;
  return (
    typeof review.id === "string" &&
    typeof review.productHandle === "string" &&
    typeof review.title === "string" &&
    typeof review.body === "string" &&
    typeof review.reviewer === "string" &&
    typeof review.date === "string" &&
    typeof review.rating === "number" &&
    review.rating >= 1 &&
    review.rating <= 5
  );
};

const isOwnList = (value: unknown): value is Review[] => Array.isArray(value) && value.every(isOwnReview);

const ownStore = createSessionStore<Review[]>(OWN_REVIEWS_KEY, [], isOwnList);

/** Every own sample review in this tab (filter by product where shown). */
export const useOwnReviews = ownStore.useValue;

/** Stores a sample review in this tab only, newest first. Returns its id. */
export function addOwnReview(review: Review) {
  ownStore.set((list) => [review, ...list]);
  return review.id;
}

export function ownReviewFor(handle: ProductHandle, draft: Required<{ [K in keyof ReviewDraft]: NonNullable<ReviewDraft[K]> }>, colour: Review["colour"], today: string): Review {
  return {
    id: `own-${handle}-${Date.now().toString(36)}`,
    productHandle: handle,
    rating: draft.rating,
    title: draft.title.trim(),
    body: draft.body.trim(),
    reviewer: draft.name.trim(),
    date: today,
    size: draft.size,
    fit: draft.fit,
    colour,
    helpfulBase: 0,
  };
}
