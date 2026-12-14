/**
 * The "Write a sample review" form's rules (Phase 5). Pure: no storage, no
 * request. The form keeps what is typed in React state; a valid review is
 * stored in this tab's sessionStorage only (src/lib/reviews-store.ts) and is
 * never sent anywhere.
 */
import type { EuSize, ReviewFit, ReviewRating } from "@/types";

export interface ReviewDraft {
  rating: ReviewRating | null;
  fit: ReviewFit | null;
  size: EuSize | null;
  title: string;
  body: string;
  name: string;
}

export type ReviewField = keyof ReviewDraft;

/** Field order on the form: the first field with an error takes focus. */
export const REVIEW_FIELDS: readonly ReviewField[] = ["rating", "fit", "size", "title", "body", "name"];

export const EMPTY_REVIEW_DRAFT: ReviewDraft = { rating: null, fit: null, size: null, title: "", body: "", name: "" };

export const REVIEW_LIMITS = { titleMax: 80, bodyMin: 20, bodyMax: 1000, nameMax: 30 } as const;

export type ReviewErrors = Partial<Record<ReviewField, string>>;

export function validateReviewDraft(draft: ReviewDraft): ReviewErrors {
  const errors: ReviewErrors = {};
  if (draft.rating === null) errors.rating = "Choose a star rating.";
  if (draft.fit === null) errors.fit = "Choose how the shoe fitted.";
  if (draft.size === null) errors.size = "Choose the size you bought.";
  const title = draft.title.trim();
  if (!title) errors.title = "Add a short title.";
  else if (title.length > REVIEW_LIMITS.titleMax) errors.title = `Keep the title to ${REVIEW_LIMITS.titleMax} characters.`;
  const body = draft.body.trim();
  if (body.length < REVIEW_LIMITS.bodyMin) errors.body = `Write at least ${REVIEW_LIMITS.bodyMin} characters.`;
  else if (body.length > REVIEW_LIMITS.bodyMax) errors.body = `Keep the review to ${REVIEW_LIMITS.bodyMax} characters.`;
  const name = draft.name.trim();
  if (!name) errors.name = "Add a first name. An invented one is fine.";
  else if (name.length > REVIEW_LIMITS.nameMax) errors.name = `Keep the name to ${REVIEW_LIMITS.nameMax} characters.`;
  return errors;
}

export function firstError(errors: ReviewErrors): ReviewField | null {
  return REVIEW_FIELDS.find((field) => errors[field]) ?? null;
}
