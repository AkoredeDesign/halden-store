"use client";
/**
 * Materials marquee (structural layer since Phase 7b step 5). The row of
 * materials slides sideways only while the visitor scrolls the page
 * (useScrollSlide, src/lib/scroll-scene.ts: transform only, no GSAP); it never
 * moves by itself, so it needs no pause control (WCAG 2.2.2). Until step 5 it
 * was a 48 s CSS loop with a "Pause motion" button.
 * Reduced motion and no JavaScript: the row is still.
 */
import { useScrollSlide } from "@/lib/scroll-scene";
import styles from "./Marquee.module.css";

/** Each group repeats the list so one group is wider than a 1920 px screen plus the slide. */
const REPEAT = 2;

export function Marquee({ items }: { items: readonly string[] }) {
  const trackRef = useScrollSlide<HTMLDivElement>();
  const group = Array.from({ length: REPEAT }, () => items).flat();

  return (
    <section className={styles.marquee} aria-label="Materials">
      <div className={styles.viewport}>
        <div ref={trackRef} className={styles.track} data-marquee-track="">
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
    </section>
  );
}
