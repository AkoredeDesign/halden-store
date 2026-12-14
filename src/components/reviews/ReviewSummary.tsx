/**
 * Summary block: the large average, stars, sample count, five distribution
 * bars (each a toggle button that filters the list by that rating) and the
 * fit meter. Everything is computed from the data by src/lib/reviews.ts.
 */
import type { CSSProperties, Ref } from "react";
import { formatAverage, ratingText, type ReviewSummary as Summary } from "@/lib/reviews";
import type { ReviewRating } from "@/types";
import { FitMeter } from "./FitMeter";
import { Stars } from "./Stars";
import styles from "./ReviewSummary.module.css";

interface ReviewSummaryProps {
  summary: Summary;
  /** The rating filter in force (pressed bar). */
  rating: ReviewRating | null;
  onRating: (rating: ReviewRating) => void;
  /** The large number (the count-up animates its text; the final value is in the HTML). */
  averageRef?: Ref<HTMLSpanElement>;
  ref?: Ref<HTMLDivElement>;
}

export function ReviewSummary({ summary, rating, onRating, averageRef, ref }: ReviewSummaryProps) {
  return (
    <div ref={ref} className={styles.summary} data-review-summary="">
      <div className={styles.overall}>
        <p className={styles.average}>
          <span ref={averageRef} aria-hidden="true" data-average="">
            {formatAverage(summary.average)}
          </span>
          <span className="visually-hidden">{ratingText(summary)}</span>
        </p>
        <div className={styles.overallText}>
          <Stars value={summary.average} size="lg" />
          <p className={styles.count} aria-hidden="true">
            Based on {summary.count} sample reviews
          </p>
        </div>
      </div>

      <div className={styles.breakdown} role="group" aria-labelledby="reviews-breakdown-label">
        <h3 id="reviews-breakdown-label" className={styles.breakdownTitle}>
          Rating breakdown <span className={styles.hint}>Choose a row to filter</span>
        </h3>
        <ul className={styles.bars}>
          {summary.distribution.map((row, index) => (
            <li key={row.rating}>
              <button
                type="button"
                className={styles.bar}
                aria-pressed={rating === row.rating}
                onClick={() => onRating(row.rating)}
                data-rating-bar={row.rating}
                style={{ "--share": row.percent / 100, "--bar-index": index } as CSSProperties}
              >
                <span className={styles.barLabel}>
                  {row.rating} {row.rating === 1 ? "star" : "stars"}
                </span>
                <span className={styles.track} aria-hidden="true">
                  <span className={styles.fill} data-bar-fill="" />
                </span>
                <span className={styles.barCount} aria-hidden="true">
                  {row.count}
                </span>
                <span className="visually-hidden">
                  , {row.count} {row.count === 1 ? "review" : "reviews"}, {row.percent}%
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <FitMeter summary={summary} />
    </div>
  );
}
