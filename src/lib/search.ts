/**
 * Product search (Phase 6b): pure functions shared by the search overlay (in
 * the browser) and the /search page (on the server), so both give the same
 * results in the same order. Client-side only: nothing is sent anywhere.
 *
 * Matching: the query is split into words; every word must appear in at
 * least one field (name, collection, colours, materials, tagline,
 * description). Scoring puts name matches first: a name that starts with the
 * word scores highest, then a name containing it, then the collection,
 * colours, materials, tagline and description. Ties keep catalogue order.
 */
import type { RatingSummary } from "./reviews";

export interface SearchItem {
  handle: string;
  title: string;
  collection: string;
  collectionHandle: string;
  colours: readonly string[];
  materials: readonly string[];
  tagline: string;
  description: string;
  price: string;
  rating: RatingSummary;
  /** The primary colour's side image. */
  image: { src: string; width: number; height: number; alt: string };
  href: string;
}

/** Longest query kept (characters); longer input is cut, never an error. */
export const SEARCH_MAX_QUERY = 80;
/** Results shown in the overlay; the /search page shows them all. */
export const SEARCH_OVERLAY_LIMIT = 6;
/** Products shown on an empty query ("first 4 by rating count"). */
export const SEARCH_START_COUNT = 4;
/** The overlay waits this long after the last key before searching, in ms (input timing, not motion). */
export const SEARCH_DEBOUNCE = 120;

const WEIGHTS = {
  nameStart: 100,
  name: 60,
  collection: 30,
  colour: 20,
  material: 15,
  tagline: 10,
  description: 5,
} as const;

/** Trims, collapses spaces and caps the length. */
export function normaliseQuery(raw: string | null | undefined): string {
  return (raw ?? "").replace(/\s+/g, " ").trim().slice(0, SEARCH_MAX_QUERY);
}

/** Lower-case words of the query, without duplicates. */
export function queryTerms(query: string): string[] {
  return [...new Set(normaliseQuery(query).toLowerCase().split(" ").filter(Boolean))];
}

function scoreTerm(item: SearchItem, term: string): number {
  const name = item.title.toLowerCase();
  let score = 0;
  if (name.startsWith(term)) score += WEIGHTS.nameStart;
  else if (name.includes(term)) score += WEIGHTS.name;
  if (item.collection.toLowerCase().includes(term)) score += WEIGHTS.collection;
  if (item.colours.some((colour) => colour.toLowerCase().includes(term))) score += WEIGHTS.colour;
  if (item.materials.some((material) => material.toLowerCase().includes(term))) score += WEIGHTS.material;
  if (item.tagline.toLowerCase().includes(term)) score += WEIGHTS.tagline;
  if (item.description.toLowerCase().includes(term)) score += WEIGHTS.description;
  return score;
}

/** Items matching every word of the query, best first. An empty query matches nothing. */
export function searchProducts<T extends SearchItem>(index: readonly T[], query: string): T[] {
  const terms = queryTerms(query);
  if (!terms.length) return [];
  return index
    .map((item, order) => {
      let total = 0;
      for (const term of terms) {
        const score = scoreTerm(item, term);
        if (!score) return null;
        total += score;
      }
      return { item, total, order };
    })
    .filter((entry): entry is { item: T; total: number; order: number } => entry !== null)
    .sort((a, b) => b.total - a.total || a.order - b.order)
    .map((entry) => entry.item);
}

/** The products shown before anything is typed: the first four by sample review count (ties: catalogue order). */
export function startItems<T extends SearchItem>(index: readonly T[]): T[] {
  return index
    .map((item, order) => ({ item, order }))
    .sort((a, b) => b.item.rating.count - a.item.rating.count || a.order - b.order)
    .slice(0, SEARCH_START_COUNT)
    .map((entry) => entry.item);
}

export interface TextPart {
  text: string;
  match: boolean;
}

/** Splits text into matching and plain parts for the query's words (case-insensitive). */
export function highlightParts(text: string, query: string): TextPart[] {
  const terms = queryTerms(query);
  if (!terms.length) return [{ text, match: false }];
  const lower = text.toLowerCase();
  const marks = new Array<boolean>(text.length).fill(false);
  for (const term of terms) {
    let at = lower.indexOf(term);
    while (at !== -1) {
      for (let i = at; i < at + term.length; i += 1) marks[i] = true;
      at = lower.indexOf(term, at + term.length);
    }
  }
  const parts: TextPart[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const last = parts[parts.length - 1];
    if (last && last.match === marks[i]) last.text += text[i];
    else parts.push({ text: text[i], match: marks[i] });
  }
  return parts.length ? parts : [{ text, match: false }];
}

/** The /search URL for a query. */
export function searchHref(query: string): string {
  const q = normaliseQuery(query);
  return q ? `/search?q=${encodeURIComponent(q)}` : "/search";
}
