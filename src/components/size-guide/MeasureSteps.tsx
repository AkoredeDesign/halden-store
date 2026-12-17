/**
 * "How to measure your foot": three steps, each with a small line drawing
 * (original SVG, no photos). Decorative drawings, so aria-hidden; the text
 * carries the instruction. Strokes use currentColor and the accent through CSS.
 */
import type { CSSProperties, ReactNode } from "react";
import styles from "./SizeGuide.module.css";

const FOOT =
  "M50 146 C41 146 38 134 39 118 C40 98 36 80 38 62 C40 42 47 30 59 28 C71 26 81 35 82 51 C83 68 80 90 80 110 C80 130 77 146 66 146 Z";

function Base({ children }: { children?: ReactNode }) {
  return (
    <svg className={styles.measureArt} viewBox="0 0 120 160" aria-hidden="true" focusable="false">
      <rect className={styles.artPaper} x="24" y="14" width="72" height="134" rx="2" />
      <line className={styles.artWall} x1="8" y1="149" x2="112" y2="149" />
      {children}
    </svg>
  );
}

const steps = [
  {
    title: "Stand on paper",
    text: "Late in the day, put a sheet of paper on a hard floor against a wall. Stand on it with your heel touching the wall.",
    art: (
      <Base>
        <path className={styles.artFoot} d={FOOT} />
      </Base>
    ),
  },
  {
    title: "Mark your longest toe",
    text: "Keep the pencil upright and mark the tip of your longest toe. It is not always the big toe.",
    art: (
      <Base>
        <path className={styles.artFoot} d={FOOT} />
        <line className={styles.artMark} x1="46" y1="24" x2="74" y2="24" />
        <line className={styles.artPencil} x1="74" y1="24" x2="92" y2="6" />
      </Base>
    ),
  },
  {
    title: "Measure wall to mark",
    text: "Step off and measure from the wall to the mark. Measure both feet and use the longer one.",
    art: (
      <Base>
        <line className={styles.artMark} x1="46" y1="24" x2="74" y2="24" />
        <line className={styles.artMeasure} x1="60" y1="144" x2="60" y2="30" />
        <polyline className={styles.artMeasure} points="54,36 60,28 66,36" />
        <polyline className={styles.artMeasure} points="54,138 60,146 66,138" />
      </Base>
    ),
  },
] as const;

export function MeasureSteps() {
  return (
    <ol className={styles.measure}>
      {steps.map((step, index) => (
        <li key={step.title} className={styles.measureStep} data-reveal="" style={{ "--reveal-index": index } as CSSProperties}>
          {step.art}
          <p className={styles.measureNumber} aria-hidden="true">
            Step {index + 1}
          </p>
          <h3 className={styles.measureTitle}>{step.title}</h3>
          <p className={styles.measureText}>{step.text}</p>
        </li>
      ))}
    </ol>
  );
}
