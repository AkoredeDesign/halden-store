/**
 * One sample review: illustrated initials avatar (no photo), name, colour and
 * size bought, date, stars, title, body, fit tag and a cosmetic "Helpful (n)"
 * button. Visitors' own sample reviews carry a "Your sample review" tag.
 * There is no "verified" badge of any kind, on purpose.
 */
import type { CSSProperties } from "react";
import { avatarTint, FIT_NAMES, formatReviewDate, initials } from "@/lib/reviews";
import type { ColourName, Review } from "@/types";
import { Stars } from "./Stars";
import styles from "./ReviewCard.module.css";

interface ReviewCardProps {
  review: Review;
  /** Colour bought; null for a visitor's own sample review (the form does not ask). */
  colourName: ColourName | null;
  /** Visitor's own sample review (this tab only). */
  own?: boolean;
  helpful?: { count: number; voted: boolean; onVote: () => void };
  /** Index in the first page, for the reveal stagger. */
  index?: number;
}

export function ReviewCard({ review, colourName, own = false, helpful, index = 0 }: ReviewCardProps) {
  const titleId = `review-${review.id}-title`;
  return (
    <article
      className={styles.card}
      aria-labelledby={titleId}
      tabIndex={-1}
      data-review-id={review.id}
      data-review-rating={review.rating}
      data-own={own || undefined}
      style={{ "--card-index": index } as CSSProperties}
    >
      <div className={styles.head}>
        <span className={styles.avatar} data-tint={avatarTint(review.reviewer)} aria-hidden="true">
          {initials(review.reviewer)}
        </span>
        <div className={styles.who}>
          <p className={styles.name} data-reviewer="">
            {review.reviewer}
          </p>
          <p className={styles.meta}>
            {colourName ? `${colourName}, ` : ""}EU {review.size}
          </p>
        </div>
        <p className={styles.date}>
          <time dateTime={review.date}>{formatReviewDate(review.date)}</time>
        </p>
      </div>

      <p className={styles.stars}>
        <Stars value={review.rating} />
        <span className="visually-hidden">Rated {review.rating} out of 5</span>
      </p>
      {own ? <p className={styles.ownTag}>Your sample review</p> : null}
      <h3 id={titleId} className={styles.title}>
        {review.title}
      </h3>
      <p className={styles.body}>{review.body}</p>

      <div className={styles.foot}>
        <p className={styles.fitTag} data-review-fit={review.fit}>
          Fit: {FIT_NAMES[review.fit].toLowerCase()}
        </p>
        {helpful ? (
          <button
            type="button"
            className={styles.helpful}
            aria-pressed={helpful.voted}
            onClick={helpful.onVote}
            data-helpful=""
          >
            Helpful ({helpful.count})
          </button>
        ) : null}
      </div>
    </article>
  );
}
