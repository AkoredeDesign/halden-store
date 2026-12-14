"use client";
/**
 * New arrivals swipe row (structural layer, MOTION.md "New arrivals row").
 *
 * - Native horizontal scroll with scroll-snap (no library).
 * - Below 1024 px, where one card sits in the centre, the centred card scales
 *   0.92 to 1 as it comes to the middle. On desktop four cards show side by
 *   side and none is "centred", so they stay at full size.
 * - A thin progress bar follows the scroll (transform: scaleX).
 * - Keyboard: the row is a focusable region; arrow keys move one card. Each
 *   card is a normal link.
 * - Reduced motion: no scaling; arrow keys jump instead of gliding.
 * The heading and the row reveal once (fade-up); prices are never hidden
 * longer than the 600 ms reveal (rule 2).
 */
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import type { CardProduct } from "@/lib/card-product";
import { motionScene } from "@/lib/motion";
import { Reveal } from "@/lib/motion-reveal";
import { prefersReducedMotion } from "@/lib/reveal";
import styles from "./NewArrivals.module.css";

const SCALE_QUERY = "(max-width: 1023px)";

export function NewArrivals({ products, title }: { products: readonly CardProduct[]; title: string }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const row = rowRef.current;
    const bar = barRef.current;
    if (!row || !bar) return;
    const reduced = prefersReducedMotion();
    const scaleQuery = window.matchMedia(SCALE_QUERY);
    const slides = Array.from(row.querySelectorAll<HTMLElement>("[data-slide]"));
    const { cardScaleMin } = motionScene.row;
    let frame = 0;

    const update = () => {
      frame = 0;
      const max = row.scrollWidth - row.clientWidth;
      const visible = row.clientWidth / row.scrollWidth;
      const progress = max > 0 ? row.scrollLeft / max : 1;
      // The bar starts at the share already visible and fills to 1.
      bar.style.transform = `scaleX(${visible + (1 - visible) * progress})`;

      const scale = !reduced && scaleQuery.matches;
      const rowBox = row.getBoundingClientRect();
      const centre = rowBox.left + rowBox.width / 2;
      for (const slide of slides) {
        if (!scale) {
          slide.style.removeProperty("transform");
          continue;
        }
        const box = slide.getBoundingClientRect();
        const distance = Math.min(1, Math.abs(box.left + box.width / 2 - centre) / box.width);
        slide.style.transform = `scale(${1 - distance * (1 - cardScaleMin)})`;
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    row.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    scaleQuery.addEventListener("change", schedule);
    return () => {
      row.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      scaleQuery.removeEventListener("change", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const row = event.currentTarget;
    const slide = row.querySelector<HTMLElement>("[data-slide]");
    const step = slide ? slide.getBoundingClientRect().width : row.clientWidth;
    row.scrollBy({
      left: event.key === "ArrowRight" ? step : -step,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  return (
    <section className={styles.section} aria-labelledby="new-arrivals-title" id="new-arrivals">
      <div className="container">
        <Reveal className={styles.head}>
          <h2 id="new-arrivals-title" className={styles.title}>
            {title}
          </h2>
          <Link href="/collections/all" className={styles.all}>
            Shop all
          </Link>
        </Reveal>
      </div>

      <Reveal>
        <div
          ref={rowRef}
          className={styles.row}
          role="region"
          aria-label={`${title}: scroll sideways or use the arrow keys`}
          tabIndex={0}
          onKeyDown={onKeyDown}
        >
          <ul className={styles.track}>
            {products.map((product) => (
              <li key={product.handle} className={styles.slide} data-slide="" data-motion-layer="">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </div>
        <div className="container">
          <div className={styles.progress} aria-hidden="true" data-testid="new-arrivals-progress">
            <span ref={barRef} className={styles.bar} />
          </div>
        </div>
      </Reveal>
    </section>
  );
}
