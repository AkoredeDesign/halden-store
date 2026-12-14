/**
 * Review selectors (Phase 5): pure functions over the sample reviews in
 * src/data/reviews.ts. Average, count, star distribution and fit share are
 * always computed here from the data, never written down. Safe on the server
 * and in the browser (no data import here, so the client never loads the
 * other products' reviews).
 */
import type { EuSize, Review, ReviewFit, ReviewRating } from "@/types";

export const RATINGS: readonly ReviewRating[] = [5, 4, 3, 2, 1];
export const REVIEW_FITS: readonly ReviewFit[] = ["runs-small", "true-to-size", "runs-large"];

export const FIT_NAMES: Record<ReviewFit, string> = {
  "runs-small": "Runs small",
  "true-to-size": "True to size",
  "runs-large": "Runs large",
};

/** The fit as a point on the -1 (small) to 1 (large) scale. */
const FIT_POINT: Record<ReviewFit, number> = { "runs-small": -1, "true-to-size": 0, "runs-large": 1 };

/** The label every reviews section carries, near its heading (concept-store rule 3). */
export const SAMPLE_REVIEWS_LABEL = "Sample reviews, concept store";

export interface RatingSummary {
  /** Rounded to one decimal place. */
  average: number;
  count: number;
}

export interface ReviewSummary extends RatingSummary {
  /** 5 to 1 stars, with the count and the whole-percent share of each. */
  distribution: readonly { rating: ReviewRating; count: number; percent: number }[];
  fit: {
    shares: readonly { fit: ReviewFit; count: number; percent: number }[];
    /** Weighted position on the scale, -1 (runs small) to 1 (runs large). */
    position: number;
    /** The most common answer (ties go to "true to size", then scale order). */
    most: { fit: ReviewFit; percent: number };
  };
}

const percentOf = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export function ratingSummary(reviews: readonly Review[]): RatingSummary {
  const count = reviews.length;
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return { count, average: count ? Math.round((total / count) * 10) / 10 : 0 };
}

export function summarizeReviews(reviews: readonly Review[]): ReviewSummary {
  const { average, count } = ratingSummary(reviews);
  const distribution = RATINGS.map((rating) => {
    const n = reviews.filter((review) => review.rating === rating).length;
    return { rating, count: n, percent: percentOf(n, count) };
  });
  const shares = REVIEW_FITS.map((fit) => {
    const n = reviews.filter((review) => review.fit === fit).length;
    return { fit, count: n, percent: percentOf(n, count) };
  });
  const position = count ? reviews.reduce((sum, review) => sum + FIT_POINT[review.fit], 0) / count : 0;
  const order: readonly ReviewFit[] = ["true-to-size", "runs-small", "runs-large"];
  const top = order.reduce((best, fit) => {
    const share = shares.find((item) => item.fit === fit)!;
    return share.count > best.count ? share : best;
  }, shares.find((item) => item.fit === "true-to-size")!);
  return { average, count, distribution, fit: { shares, position, most: { fit: top.fit, percent: top.percent } } };
}

/** "4.6" (always one decimal, so the number keeps its width). */
export function formatAverage(average: number): string {
  return average.toFixed(1);
}

/** Screen-reader text for a star rating. */
export function ratingText({ average, count }: RatingSummary): string {
  return `Rated ${formatAverage(average)} out of 5 from ${count} sample ${count === 1 ? "review" : "reviews"}`;
}

/** "Most reviewers say: true to size (68%)" */
export function fitSummaryText(summary: ReviewSummary): string {
  const { fit, percent } = summary.fit.most;
  return `Most reviewers say: ${FIT_NAMES[fit].toLowerCase()} (${percent}%)`;
}

/* ---------------------------------------------------------------------
 * Sort and filter
 * ------------------------------------------------------------------- */

export type ReviewSort = "helpful" | "newest" | "highest" | "lowest";

export const REVIEW_SORTS: readonly { value: ReviewSort; label: string }[] = [
  { value: "helpful", label: "Most helpful" },
  { value: "newest", label: "Newest" },
  { value: "highest", label: "Highest rating" },
  { value: "lowest", label: "Lowest rating" },
];

export const DEFAULT_REVIEW_SORT: ReviewSort = "helpful";

export interface ReviewFilters {
  rating: ReviewRating | null;
  fit: ReviewFit | null;
  size: EuSize | null;
}

export const NO_REVIEW_FILTERS: ReviewFilters = { rating: null, fit: null, size: null };

const byNewest = (a: Review, b: Review) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id);

/**
 * Sorted copy. "Most helpful" uses the sample count only, so a visitor's own
 * vote never reorders the list under their pointer.
 */
export function sortReviews(reviews: readonly Review[], sort: ReviewSort): Review[] {
  const list = [...reviews];
  switch (sort) {
    case "newest":
      return list.sort(byNewest);
    case "highest":
      return list.sort((a, b) => b.rating - a.rating || byNewest(a, b));
    case "lowest":
      return list.sort((a, b) => a.rating - b.rating || byNewest(a, b));
    default:
      return list.sort((a, b) => b.helpfulBase - a.helpfulBase || byNewest(a, b));
  }
}

export function filterReviews(reviews: readonly Review[], filters: ReviewFilters): Review[] {
  return reviews.filter(
    (review) =>
      (filters.rating === null || review.rating === filters.rating) &&
      (filters.fit === null || review.fit === filters.fit) &&
      (filters.size === null || review.size === filters.size),
  );
}

/** The sizes reviewers bought, in size order (the size filter's options). */
export function reviewedSizes(reviews: readonly Review[]): EuSize[] {
  return [...new Set(reviews.map((review) => review.size))].sort();
}

/** First page and each "Show more" step. */
export const REVIEWS_PAGE_SIZE = 5;

/* ---------------------------------------------------------------------
 * Display helpers
 * ------------------------------------------------------------------- */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "12 November 2026", from an ISO date. Fixed words, so server and browser agree. */
export function formatReviewDate(iso: string): string {
  const [year, month, day] = iso.split("-").map((part) => Number.parseInt(part, 10));
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** "Tomas R." to "TR" (illustrated initials avatar). */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

/** One of three avatar tints, picked from the name (stable). */
export function avatarTint(name: string): 0 | 1 | 2 {
  let sum = 0;
  for (const char of name) sum += char.charCodeAt(0);
  return (sum % 3) as 0 | 1 | 2;
}

/* ---------------------------------------------------------------------
 * URL state: ?rsort=&rrating=&rfit=&rsize= (other parameters, such as
 * ?colour=, are kept as they are). Defaults are left out of the address.
 * ------------------------------------------------------------------- */

export const REVIEW_PARAMS = { sort: "rsort", rating: "rrating", fit: "rfit", size: "rsize" } as const;

const FIT_PARAM: Record<ReviewFit, string> = { "runs-small": "small", "true-to-size": "true", "runs-large": "large" };

export interface ReviewView {
  sort: ReviewSort;
  filters: ReviewFilters;
}

export function readReviewView(search: string, sizes: readonly EuSize[]): ReviewView {
  const params = new URLSearchParams(search);
  const sort = REVIEW_SORTS.find((item) => item.value === params.get(REVIEW_PARAMS.sort))?.value ?? DEFAULT_REVIEW_SORT;
  const ratingValue = Number(params.get(REVIEW_PARAMS.rating));
  const rating = RATINGS.find((item) => item === ratingValue) ?? null;
  const fitValue = params.get(REVIEW_PARAMS.fit);
  const fit = REVIEW_FITS.find((item) => FIT_PARAM[item] === fitValue) ?? null;
  const size = sizes.find((item) => item === params.get(REVIEW_PARAMS.size)) ?? null;
  return { sort, filters: { rating, fit, size } };
}

/** The current address with the review view written in (defaults removed). */
export function reviewViewUrl(href: string, view: ReviewView): string {
  const url = new URL(href);
  const set = (key: string, value: string | null) => (value === null ? url.searchParams.delete(key) : url.searchParams.set(key, value));
  set(REVIEW_PARAMS.sort, view.sort === DEFAULT_REVIEW_SORT ? null : view.sort);
  set(REVIEW_PARAMS.rating, view.filters.rating === null ? null : String(view.filters.rating));
  set(REVIEW_PARAMS.fit, view.filters.fit === null ? null : FIT_PARAM[view.filters.fit]);
  set(REVIEW_PARAMS.size, view.filters.size);
  return `${url.pathname}${url.search}${url.hash}`;
}
