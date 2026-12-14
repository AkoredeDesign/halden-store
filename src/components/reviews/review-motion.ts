"use client";
/**
 * Reviews motion (MOTION.md, "Built in Phase 5"). Transform and opacity only,
 * every value from src/lib/motion.ts, every reveal once. Reduced motion: no
 * count-up, no fades, everything shown at once (observePlayOnce sets "done").
 *
 * - Structural, on first entry: the average counts up (cosmetic: the final
 *   number is in the HTML and read by screen readers from text that never
 *   changes), the distribution bars grow with scaleX in a stagger, the fit
 *   marker slides to its place, the first page of cards rises in a stagger.
 * - Feedback: a sort or filter change fades the whole list in (opacity plus a
 *   short rise), never per-card choreography; "Show more" fades the new cards in.
 */
import { bezierEase, easing, ms, px } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reveal";
import { formatAverage } from "@/lib/reviews";

const shown = (value: number) => formatAverage(Math.max(0, Math.min(5, value)));

/** Counts the large average up from 0.0 to its value, writing the same text node. */
export function countUp(element: HTMLElement, value: number) {
  const node = element.firstChild;
  if (!node || prefersReducedMotion()) return;
  const duration = ms("--motion-duration-slow");
  const ease = bezierEase("--motion-ease-out");
  const final = node.nodeValue;
  const start = performance.now();
  const step = (now: number) => {
    const progress = Math.min(1, (now - start) / duration);
    node.nodeValue = progress >= 1 ? final : shown(value * ease(progress));
    if (progress < 1) requestAnimationFrame(step);
  };
  node.nodeValue = shown(0);
  requestAnimationFrame(step);
}

/** Sort or filter change: the list fades in with a short rise (base token). */
export function fadeList(list: HTMLElement | null) {
  if (!list || prefersReducedMotion()) return;
  list.animate(
    [
      { opacity: 0, transform: `translate3d(0, ${px("--motion-distance-lift")}px, 0)` },
      { opacity: 1, transform: "none" },
    ],
    { duration: ms("--motion-duration-base"), easing: easing("--motion-ease-out") },
  );
}

/** "Show more": the new cards fade in (base token, opacity only). */
export function fadeIn(elements: readonly Element[]) {
  if (prefersReducedMotion()) return;
  for (const element of elements) {
    element.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: ms("--motion-duration-base"),
      easing: easing("--motion-ease-out"),
    });
  }
}
