"use client";
/**
 * "How a suede shoe is made": a vertical timeline (MOTION.md, Phase 6a).
 *
 * - Structural: the line is drawn (scaleY) as the reader scrolls through the
 *   steps, and only ever grows (useScrollDraw). Each step rises once as it
 *   enters (data-reveal, src/lib/reveal.ts).
 * - Reduced motion: the line is drawn and every step is shown at once.
 *   No JavaScript: the same, from CSS alone.
 */
import type { CSSProperties } from "react";
import type { CraftStep } from "@/data/about";
import { useReveal } from "@/lib/reveal";
import { useScrollDraw } from "@/lib/scroll-scene";
import styles from "./About.module.css";

export function CraftTimeline({ steps }: { steps: readonly CraftStep[] }) {
  const lineRef = useScrollDraw<HTMLDivElement>();
  const listRef = useReveal<HTMLOListElement>({ settleInView: true });

  return (
    <div ref={lineRef} className={styles.timeline} data-timeline="">
      <div className={styles.track} aria-hidden="true">
        <div className={styles.trackFill} data-timeline-line="" />
      </div>
      <ol ref={listRef} className={styles.steps}>
        {steps.map((step, index) => (
          <li key={step.title} className={styles.step} data-reveal="" style={{ "--reveal-index": 0 } as CSSProperties}>
            <span className={styles.stepNumber} aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className={styles.stepTitle}>
              <span className="visually-hidden">Step {index + 1}: </span>
              {step.title}
            </h3>
            <p className={styles.stepText}>{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
