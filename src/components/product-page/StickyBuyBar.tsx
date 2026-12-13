"use client";
/**
 * Sticky buy bar, below 1024 px only (feedback layer; MOTION.md "Sticky buy
 * bar"). It slides up (transform, base token, ease-out) once the main
 * add-to-bag button has scrolled off the top of the screen, and slides away
 * when that button is back in view. Name, colour, size (or "Select a size"),
 * price and the same add-to-bag button and logic as the buy panel.
 *
 * - Respects the bottom safe-area inset; while it shows, the page gets a
 *   matching scroll-padding, so a focused control is never scrolled under it.
 * - Hidden: off-screen, visibility hidden and inert (no focus, not read).
 * - Reduced motion: it appears and goes without sliding.
 * - No JavaScript: not shown (data-js-only), the buy panel is the only one.
 */
import { useEffect, useState, type RefObject } from "react";
import { AddButton } from "./AddToBag";
import styles from "./StickyBuyBar.module.css";

interface StickyBuyBarProps {
  /** The main add-to-bag button; the bar shows once it is above the screen. */
  targetRef: RefObject<HTMLElement | null>;
  title: string;
  colourName: string;
  sizeLabel: string | null;
  price: string;
  added: boolean;
  onPress: (button: HTMLButtonElement) => void;
}

export function StickyBuyBar({ targetRef, title, colourName, sizeLabel, price, added, onPress }: StickyBuyBarProps) {
  const [visible, setVisible] = useState(false);

  // A passive scroll check (one read per frame), not an IntersectionObserver:
  // a jump from below the screen to above it (a fast fling, a keyboard jump)
  // never changes the intersection, so an observer would miss it.
  useEffect(() => {
    const target = targetRef.current;
    if (!target) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      // Shown only once the button has left through the top, not while it is still below.
      const next = target.getBoundingClientRect().bottom <= 0;
      setVisible((previous) => (previous === next ? previous : next));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [targetRef]);

  return (
    <div className={styles.bar} data-buy-bar="" data-visible={visible} inert={!visible} data-js-only="">
      <div className={`container ${styles.inner}`}>
        <div className={styles.summary}>
          <p className={styles.line}>
            <span className={styles.name}>{title}</span>
            <span className={styles.price}>{price}</span>
          </p>
          <p className={styles.meta}>
            {colourName}
            <span aria-hidden="true"> · </span>
            {sizeLabel ?? "Select a size"}
          </p>
        </div>
        <AddButton compact hasSize={sizeLabel !== null} added={added} onPress={onPress} />
      </div>
    </div>
  );
}
