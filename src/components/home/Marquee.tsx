"use client";
/**
 * Materials marquee (ambient layer). A slow CSS ticker, no GSAP.
 *
 * WCAG 2.2.2: it moves for longer than 5 seconds, so it has a visible pause
 * button. The button sets the one shared "pause motion" state
 * (src/lib/motion-pause.ts), which also stops the hero shoe's shadow drift and
 * the scroll cue. Reduced motion: the ticker is static and the button is hidden
 * (nothing on the page moves on its own).
 */
import { useMotionPaused } from "@/lib/motion-pause";
import styles from "./Marquee.module.css";

/** Each group repeats the list so one group is wider than a 1440 px screen. */
const REPEAT = 2;

export function Marquee({ items }: { items: readonly string[] }) {
  const [paused, setPaused] = useMotionPaused();
  const group = Array.from({ length: REPEAT }, () => items).flat();

  return (
    <section className={styles.marquee} aria-label="Materials">
      <div className={styles.viewport}>
        <div className={styles.track} data-motion-ambient="">
          <ul className={styles.group}>
            {group.map((item, index) => (
              <li key={index} className={styles.item} aria-hidden={index >= items.length ? true : undefined}>
                {item}
              </li>
            ))}
          </ul>
          <ul className={styles.group} aria-hidden="true">
            {group.map((item, index) => (
              <li key={index} className={styles.item}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="container">
        <button type="button" className={styles.pause} onClick={() => setPaused(!paused)}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            {paused ? <path d="M5 3.5v9l7-4.5-7-4.5Z" fill="currentColor" /> : <path d="M5 3h2v10H5zM9 3h2v10H9z" fill="currentColor" />}
          </svg>
          {paused ? "Play motion" : "Pause motion"}
        </button>
      </div>
    </section>
  );
}
