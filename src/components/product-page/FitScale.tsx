"use client";
/**
 * Three-point fit scale: Runs small, True to size, Runs large (feedback layer).
 * The marker slides from the left end into place the first time the scale is
 * on screen (transform and opacity, slow token, ease-out). The position is
 * also written out as text below the scale, so the picture is never the only
 * way to read it. Reduced motion or no JavaScript: the marker is simply there.
 */
import { useEffect, useRef, type CSSProperties } from "react";
import { prefersReducedMotion } from "@/lib/reveal";
import type { FitValue } from "@/types";
import styles from "./FitScale.module.css";

export const FIT_LABELS: Record<FitValue, string> = {
  [-1]: "Runs small",
  0: "True to size",
  1: "Runs large",
};

const POINTS: readonly FitValue[] = [-1, 0, 1];

/**
 * The fit as text: "True to size.", "Runs small. Size up if between sizes." or,
 * when the note already says how the shoe runs ("Runs narrow. ..."), the note alone.
 */
export function fitText(fit: FitValue, fitNote: string): string {
  const label = FIT_LABELS[fit];
  const note = fitNote.toLowerCase();
  const statesFit = note.startsWith(label.toLowerCase()) || note.startsWith("runs ");
  return statesFit ? fitNote : `${label}. ${fitNote}`;
}

export function FitScale({ fit, fitNote }: { fit: FitValue; fitNote: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scale = ref.current;
    if (!scale) return;
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      scale.setAttribute("data-play", "done");
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        scale.setAttribute("data-play", "run");
        observer.disconnect();
      },
      { threshold: 0.5 },
    );
    observer.observe(scale);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.fit} data-fit-scale="" data-fit={fit}>
      <p className={styles.heading}>Fit</p>
      <div ref={ref} className={styles.scale} aria-hidden="true" style={{ "--fit": fit } as CSSProperties}>
        <span className={styles.track} />
        {POINTS.map((point) => (
          <span key={point} className={styles.tick} data-point={point} />
        ))}
        <span className={styles.lane} data-fit-marker="">
          <span className={styles.marker} />
        </span>
      </div>
      <ul className={styles.labels} aria-hidden="true">
        {POINTS.map((point) => (
          <li key={point} data-current={point === fit}>
            {FIT_LABELS[point]}
          </li>
        ))}
      </ul>
      <p className={styles.text} data-fit-text="">
        {fitText(fit, fitNote)}
      </p>
    </div>
  );
}
