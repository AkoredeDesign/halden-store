/**
 * Star rating drawn as SVG with a partial fill (Phase 5). Two layers of the
 * same five stars: the empty ones, and the filled ones clipped to the rating's
 * share of the width (4.6 fills 92 percent). The picture is aria-hidden; the
 * wrapper reads "Rated 4.6 out of 5 from 11 sample reviews" (ratingText), so
 * screen readers get the number and the word "sample".
 *
 * No hooks and no ids, so it renders the same on the server and in the
 * browser, and many can sit on one page.
 */
import type { CSSProperties } from "react";
import { formatAverage, ratingText, type RatingSummary } from "@/lib/reviews";
import styles from "./Stars.module.css";

const STAR = "M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z";

function Row() {
  return (
    <svg viewBox="0 0 120 24" className={styles.row} aria-hidden="true" focusable="false">
      {[0, 1, 2, 3, 4].map((index) => (
        <path key={index} d={STAR} transform={`translate(${index * 24} 0)`} />
      ))}
    </svg>
  );
}

export type StarSize = "sm" | "md" | "lg";

/** The stars alone (decorative). `value` is 0 to 5. */
export function Stars({ value, size = "sm", className }: { value: number; size?: StarSize; className?: string }) {
  const share = Math.max(0, Math.min(1, value / 5));
  return (
    <span
      className={`${styles.stars} ${className ?? ""}`}
      data-size={size}
      data-stars={formatAverage(value)}
      style={{ "--star-fill": share } as CSSProperties}
      aria-hidden="true"
    >
      <span className={styles.empty}>
        <Row />
      </span>
      <span className={styles.filled}>
        <Row />
      </span>
    </span>
  );
}

/**
 * Stars plus a short visible line ("4.6 (11)" or a custom text), read as one
 * sentence: "Rated 4.6 out of 5 from 11 sample reviews".
 */
export function StarRating({
  summary,
  size = "sm",
  text,
  className,
  textClassName,
}: {
  summary: RatingSummary;
  size?: StarSize;
  /** Visible text after the stars; defaults to "4.6 (11)". */
  text?: string;
  className?: string;
  textClassName?: string;
}) {
  return (
    <span className={`${styles.rating} ${className ?? ""}`} data-rating={formatAverage(summary.average)} data-count={summary.count}>
      <Stars value={summary.average} size={size} />
      <span aria-hidden="true" className={`${styles.text} ${textClassName ?? ""}`}>
        {text ?? `${formatAverage(summary.average)} (${summary.count})`}
      </span>
      <span className="visually-hidden">{ratingText(summary)}</span>
    </span>
  );
}
