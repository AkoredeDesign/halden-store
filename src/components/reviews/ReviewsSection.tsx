"use client";
/**
 * Reviews section on the product page (Phase 5), below the details and above
 * "Complete the look". SAMPLE CONTENT: the label "Sample reviews, concept
 * store" sits right under the heading. No review or rating markup (no JSON-LD,
 * no microdata), and nothing is ever sent anywhere.
 *
 * Server-rendered: the heading, label, summary and the first page in the
 * default order, so everything reads without JavaScript.
 */
import { useMemo } from "react";
import { REVIEWS_PAGE_SIZE, SAMPLE_REVIEWS_LABEL, sortReviews, summarizeReviews, DEFAULT_REVIEW_SORT } from "@/lib/reviews";
import type { ColourHandle, ColourName, Review } from "@/types";
import { ReviewCard } from "./ReviewCard";
import { ReviewSummary } from "./ReviewSummary";
import styles from "./ReviewsSection.module.css";

interface ReviewsSectionProps {
  title: string;
  reviews: readonly Review[];
  colours: readonly { handle: ColourHandle; name: ColourName }[];
}

export function ReviewsSection({ reviews, colours }: ReviewsSectionProps) {
  const summary = useMemo(() => summarizeReviews(reviews), [reviews]);
  const list = useMemo(() => sortReviews(reviews, DEFAULT_REVIEW_SORT).slice(0, REVIEWS_PAGE_SIZE), [reviews]);
  const colourName = (handle: ColourHandle) => colours.find((item) => item.handle === handle)?.name ?? handle;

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
            <ReviewSummary summary={summary} rating={null} onRating={() => {}} />
          </div>

          <div className={styles.main}>
            <ul className={styles.list} data-review-list="">
              {list.map((review, index) => (
                <li key={review.id}>
                  <ReviewCard review={review} colourName={colourName(review.colour)} index={index} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
