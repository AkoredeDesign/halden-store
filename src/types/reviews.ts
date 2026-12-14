import type { ColourHandle, EuSize, ProductHandle } from "./catalogue";

/**
 * Sample reviews (Phase 5). SAMPLE CONTENT for a concept store: invented
 * reviewers, invented text, labelled "Sample reviews, concept store" wherever
 * they show. No review or rating markup is ever generated from them.
 */

export type ReviewRating = 1 | 2 | 3 | 4 | 5;

/** How the shoe fitted, in the reviewer's words. */
export type ReviewFit = "runs-small" | "true-to-size" | "runs-large";

export interface Review {
  /** "ashby-01" */
  id: string;
  productHandle: ProductHandle;
  rating: ReviewRating;
  title: string;
  body: string;
  /** Invented first name plus initial, e.g. "Tomas R.". */
  reviewer: string;
  /** ISO date (YYYY-MM-DD), within the 8 months before REVIEWS_SAMPLE_DATE. */
  date: string;
  /** EU size bought. */
  size: EuSize;
  fit: ReviewFit;
  colour: ColourHandle;
  /** Sample "helpful" count; a visitor's vote adds one in their tab only. */
  helpfulBase: number;
}
