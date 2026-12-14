"use client";
/**
 * Reviews section on the product page (Phase 5), below the details and above
 * "Complete the look". SAMPLE CONTENT: the label "Sample reviews, concept
 * store" sits right under the heading. No review or rating markup (no JSON-LD,
 * no microdata), and nothing is ever sent anywhere.
 *
 * - Server-rendered: heading, label, summary and the first page in the
 *   default order ("Most helpful"), so everything reads without JavaScript.
 *   Sorting, filters, "Show more", helpful votes and the form need script
 *   (data-js-only) and enhance that HTML.
 * - Sort and filters live in the URL (?rsort=&rrating=&rfit=&rsize=) with
 *   history.replaceState; other parameters (?colour=) are kept.
 * - Layout shift: every change to the list follows a press or a key (inside
 *   the input window), and the list itself only fades (opacity plus a short
 *   rise), so nothing moves on its own.
 * - Helpful votes and own sample reviews: this tab's sessionStorage only
 *   (src/lib/reviews-store.ts). They never change the averages.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_REVIEW_SORT,
  FIT_NAMES,
  filterReviews,
  NO_REVIEW_FILTERS,
  RATINGS,
  readReviewView,
  REVIEW_FITS,
  REVIEW_SORTS,
  REVIEWS_PAGE_SIZE,
  reviewedSizes,
  reviewViewUrl,
  SAMPLE_REVIEWS_LABEL,
  sortReviews,
  summarizeReviews,
  type ReviewFilters,
  type ReviewSort,
  type ReviewView,
} from "@/lib/reviews";
import { useHelpfulVotes, useOwnReviews, voteHelpful } from "@/lib/reviews-store";
import type { ColourHandle, ColourName, EuSize, ProductHandle, Review, ReviewFit, ReviewRating } from "@/types";
import { ReviewCard } from "./ReviewCard";
import { ReviewForm } from "./ReviewForm";
import { ReviewSummary } from "./ReviewSummary";
import { countUp, fadeIn, fadeList } from "./review-motion";
import { observePlayOnce } from "@/lib/reveal";
import styles from "./ReviewsSection.module.css";

interface ReviewsSectionProps {
  handle: ProductHandle;
  title: string;
  reviews: readonly Review[];
  colours: readonly { handle: ColourHandle; name: ColourName }[];
  /** The product's sizes (the form's "Size bought" options). */
  sizes: readonly EuSize[];
}

const DEFAULT_VIEW: ReviewView = { sort: DEFAULT_REVIEW_SORT, filters: NO_REVIEW_FILTERS };

const starsLabel = (rating: ReviewRating) => `${rating} ${rating === 1 ? "star" : "stars"}`;

/** Any change to the list ends the first-page reveal, so cards never replay it. */
function settle(list: HTMLElement | null) {
  const state = list?.getAttribute("data-play");
  if (state === "pending" || state === "run") list?.setAttribute("data-play", "done");
}

function countText(shown: number, matches: number, total: number, filtered: boolean) {
  if (!filtered) return `Showing ${shown} of ${total} sample reviews`;
  if (!matches) return "No sample reviews match these filters";
  return `${matches} of ${total} sample reviews match, showing ${shown}`;
}

export function ReviewsSection({ handle, title, reviews, colours, sizes: productSizes }: ReviewsSectionProps) {
  const summary = useMemo(() => summarizeReviews(reviews), [reviews]);
  const sizes = useMemo(() => reviewedSizes(reviews), [reviews]);
  const [view, setView] = useState<ReviewView>(DEFAULT_VIEW);
  const [shown, setShown] = useState(REVIEWS_PAGE_SIZE);
  const listRef = useRef<HTMLUListElement>(null);
  const emptyRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const averageRef = useRef<HTMLSpanElement>(null);
  /** Bumped on every sort or filter change: the list fades in again. */
  const [fade, setFade] = useState(0);
  /** After "Show more": the index of the first new review, which then takes focus. */
  const firstNew = useRef<number | null>(null);
  const votes = useHelpfulVotes();
  const allOwn = useOwnReviews();
  const own = useMemo(() => allOwn.filter((review) => review.productHandle === handle), [allOwn, handle]);

  // A sort or filter in the address is applied before the first paint after hydration.
  useLayoutEffect(() => {
    if (!window.location.search) return;
    const fromUrl = readReviewView(window.location.search, sizes);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL on mount
    setView(fromUrl);
    const clean = reviewViewUrl(window.location.href, fromUrl);
    if (clean !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(window.history.state, "", clean);
    }
  }, [sizes]);

  // Structural motion, once, on first entry: count-up, bars, fit marker (summary), first page of cards (list).
  useEffect(() => {
    const summaryNode = summaryRef.current;
    const listNode = listRef.current;
    const average = summary.average;
    const stops = [
      summaryNode ? observePlayOnce(summaryNode, { onRun: () => averageRef.current && countUp(averageRef.current, average) }) : null,
      listNode ? observePlayOnce(listNode) : null,
    ];
    return () => stops.forEach((stop) => stop?.());
  }, [summary.average]);

  useEffect(() => {
    if (fade) fadeList(listRef.current ?? emptyRef.current);
  }, [fade]);

  useEffect(() => {
    const index = firstNew.current;
    if (index === null) return;
    firstNew.current = null;
    const added = Array.from(listRef.current?.querySelectorAll<HTMLElement>("article") ?? []).slice(index);
    fadeIn(added);
    added[0]?.focus();
  }, [shown]);

  const showMore = () => {
    settle(listRef.current);
    firstNew.current = shown;
    setShown((count) => count + REVIEWS_PAGE_SIZE);
  };

  const update = useCallback((next: ReviewView) => {
    settle(listRef.current);
    setView(next);
    setShown(REVIEWS_PAGE_SIZE);
    setFade((count) => count + 1);
    window.history.replaceState(window.history.state, "", reviewViewUrl(window.location.href, next));
  }, []);

  const setSort = (sort: ReviewSort) => update({ ...view, sort });
  const setFilter = <K extends keyof ReviewFilters>(key: K, value: ReviewFilters[K]) =>
    update({ ...view, filters: { ...view.filters, [key]: value } });
  const clearFilters = () => update({ ...view, filters: NO_REVIEW_FILTERS });
  const toggleRating = (rating: ReviewRating) => setFilter("rating", view.filters.rating === rating ? null : rating);

  const matches = useMemo(() => sortReviews(filterReviews(reviews, view.filters), view.sort), [reviews, view]);
  const list = matches.slice(0, shown);
  const filtered = Object.values(view.filters).some((value) => value !== null);
  const colourName = (colour: ColourHandle) => colours.find((item) => item.handle === colour)?.name ?? null;
  const helpful = (review: Review) => {
    const voted = votes.includes(review.id);
    return { count: review.helpfulBase + (voted ? 1 : 0), voted, onVote: () => voteHelpful(review.id) };
  };

  const chips: { key: keyof ReviewFilters; label: string }[] = [];
  if (view.filters.rating !== null) chips.push({ key: "rating", label: starsLabel(view.filters.rating) });
  if (view.filters.fit !== null) chips.push({ key: "fit", label: `Fit: ${FIT_NAMES[view.filters.fit].toLowerCase()}` });
  if (view.filters.size !== null) chips.push({ key: "size", label: `Size bought: EU ${view.filters.size}` });

  return (
    <section id="reviews" className={styles.section} aria-labelledby="reviews-heading" data-reviews-section="">
      <div className={`container ${styles.inner}`}>
        <header className={styles.header}>
          <h2 id="reviews-heading" className={styles.heading} tabIndex={-1}>
            Reviews
          </h2>
          <p className={styles.label} data-sample-label="">
            {SAMPLE_REVIEWS_LABEL}
          </p>
        </header>

        <div className={styles.layout}>
          <div className={styles.aside}>
            <ReviewSummary ref={summaryRef} averageRef={averageRef} summary={summary} rating={view.filters.rating} onRating={toggleRating} />
          </div>

          <div className={styles.main}>
            <ReviewForm handle={handle} title={title} sizes={productSizes} colour={colours[0].handle} />

            {own.length ? (
              <ul className={styles.list} aria-label="Your sample reviews, this tab only" data-own-reviews="">
                {own.map((review) => (
                  <li key={review.id}>
                    <ReviewCard review={review} colourName={null} own />
                  </li>
                ))}
              </ul>
            ) : null}

            <div className={styles.toolbar} data-js-only="" data-review-toolbar="">
              <label className={styles.control}>
                <span className={styles.controlLabel}>Sort</span>
                <select
                  className={styles.select}
                  value={view.sort}
                  onChange={(event) => setSort(event.target.value as ReviewSort)}
                  data-review-sort=""
                >
                  {REVIEW_SORTS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.control}>
                <span className={styles.controlLabel}>Rating</span>
                <select
                  className={styles.select}
                  value={view.filters.rating ?? ""}
                  onChange={(event) => setFilter("rating", event.target.value ? (Number(event.target.value) as ReviewRating) : null)}
                  data-review-filter="rating"
                >
                  <option value="">All ratings</option>
                  {RATINGS.map((rating) => (
                    <option key={rating} value={rating}>
                      {starsLabel(rating)}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.control}>
                <span className={styles.controlLabel}>Fit</span>
                <select
                  className={styles.select}
                  value={view.filters.fit ?? ""}
                  onChange={(event) => setFilter("fit", (event.target.value || null) as ReviewFit | null)}
                  data-review-filter="fit"
                >
                  <option value="">Any fit</option>
                  {REVIEW_FITS.map((fit) => (
                    <option key={fit} value={fit}>
                      {FIT_NAMES[fit]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.control}>
                <span className={styles.controlLabel}>Size bought</span>
                <select
                  className={styles.select}
                  value={view.filters.size ?? ""}
                  onChange={(event) => setFilter("size", (event.target.value || null) as EuSize | null)}
                  data-review-filter="size"
                >
                  <option value="">Any size</option>
                  {sizes.map((size) => (
                    <option key={size} value={size}>
                      EU {size}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {chips.length ? (
              <ul className={styles.chips} aria-label="Active review filters" data-review-chips="">
                {chips.map((chip) => (
                  <li key={chip.key}>
                    <button type="button" className={styles.chip} onClick={() => setFilter(chip.key, null)} data-review-chip={chip.key}>
                      {chip.label}
                      <span aria-hidden="true" className={styles.chipX}>
                        ×
                      </span>
                      <span className="visually-hidden">, remove filter</span>
                    </button>
                  </li>
                ))}
                <li>
                  <button type="button" className={styles.clearAll} onClick={clearFilters}>
                    Clear all
                  </button>
                </li>
              </ul>
            ) : null}

            <p className={styles.count} role="status" data-review-count="">
              {countText(list.length, matches.length, reviews.length, filtered)}
            </p>

            {matches.length ? (
              <ul ref={listRef} className={styles.list} data-review-list="">
                {list.map((review, index) => (
                  <li key={review.id}>
                    <ReviewCard review={review} colourName={colourName(review.colour)} helpful={helpful(review)} index={index} />
                  </li>
                ))}
              </ul>
            ) : (
              <div ref={emptyRef} className={styles.empty} data-review-empty="">
                <p>No sample reviews match these filters.</p>
                <button type="button" className={styles.secondaryButton} onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            )}

            {matches.length > list.length ? (
              <button
                type="button"
                className={`${styles.secondaryButton} ${styles.more}`}
                onClick={showMore}
                data-js-only=""
                data-review-more=""
              >
                Show more reviews
              </button>
            ) : null}

            <p className={styles.note}>
              Helpful counts are sample numbers. Your vote adds one in this tab only and is not sent anywhere.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
