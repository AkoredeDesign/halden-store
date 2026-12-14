/**
 * Fit meter (Phase 5): a horizontal scale, runs small / true to size / runs
 * large, with a marker at the reviewers' weighted position and the share of
 * each answer written out beneath. The scale is a picture (aria-hidden); the
 * shares and "Most reviewers say: true to size (68%)" are text.
 */
import type { CSSProperties } from "react";
import { FIT_NAMES, fitSummaryText, type ReviewSummary } from "@/lib/reviews";
import styles from "./FitMeter.module.css";

export function FitMeter({ summary }: { summary: ReviewSummary }) {
  return (
    <div className={styles.meter} data-fit-meter="" data-position={summary.fit.position.toFixed(2)}>
      <h3 className={styles.heading}>Fit</h3>
      <div className={styles.scale} aria-hidden="true" style={{ "--fit-position": summary.fit.position } as CSSProperties}>
        <span className={styles.track} />
        <span className={styles.tick} data-point="-1" />
        <span className={styles.tick} data-point="0" />
        <span className={styles.tick} data-point="1" />
        <span className={styles.lane} data-fit-meter-marker="">
          <span className={styles.marker} />
        </span>
      </div>
      <ul className={styles.labels}>
        {summary.fit.shares.map((share) => (
          <li key={share.fit} data-fit-share={share.fit}>
            <span className={styles.label}>{FIT_NAMES[share.fit]}</span>{" "}
            <span className={styles.percent}>{share.percent}%</span>
          </li>
        ))}
      </ul>
      <p className={styles.summary} data-fit-summary="">
        {fitSummaryText(summary)}
      </p>
    </div>
  );
}
