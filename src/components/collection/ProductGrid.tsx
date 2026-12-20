"use client";
/**
 * Product grid (structural layer; MOTION.md "Product grid" and "Built in Phase 2").
 *
 * Layout: 2 columns on phones, 3 from 768 px, 4 from 1280 px. Cards are the
 * Phase 1 ProductCard; while a colour filter is on, each shows that colour.
 *
 * Motion:
 * - First view, phones (2 columns): the left column's cards slide in from the
 *   left and the right column's from the right, 12 percent of the viewport
 *   width plus a fade, 70 ms stagger, once per card (ScrollTrigger.batch,
 *   once: true). The page clips overflow-x, so there is never sideways scroll.
 * - First view, tablet and desktop: cards rise with the same stagger.
 * - After a filter or sort change, cards never slide in from the sides again:
 *   the new set fades up in 320 ms (base token) with a short stagger capped so
 *   the last price shows within 600 ms (rule 2). Removed cards unmount at once.
 *   The grid keeps its previous height for 320 ms (inside the 500 ms input
 *   window), so the page does not jump while the new set settles.
 * - Reduced motion: nothing is hidden and nothing moves. No JavaScript: cells
 *   carry data-motion-reveal, which CSS hides only under html.js.
 * Transform and opacity only.
 */
import { useEffect, useLayoutEffect, useRef } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import { preferredColour, type CollectionItem, type FilterOptions, type FilterState } from "@/lib/collection-filter";
import { easeOut, ensureGsap, gsap, ScrollTrigger } from "@/lib/gsap";
import { motionLimits, motionMedia, motionScene, ms, px, seconds, secondsFromMs } from "@/lib/motion";
import { REVEAL_DONE, REVEAL_FROM, REVEAL_TARGET } from "@/lib/motion-attributes";
import { prefersReducedMotion } from "@/lib/reveal";
import styles from "./ProductGrid.module.css";

interface ProductGridProps {
  items: readonly CollectionItem[];
  state: FilterState;
  options: FilterOptions;
  /** 0 until the visitor changes a filter or the sort; then bumped on every change. */
  changeId: number;
}

const CARD_SIZES = "(min-width: 1280px) 300px, (min-width: 768px) 33vw, calc(50vw - 26px)";
const CELL = "[data-grid-cell]";

function markDone(cells: readonly Element[]) {
  for (const cell of cells) cell.setAttribute(REVEAL_DONE, "");
}

function settle(cells: readonly Element[]) {
  markDone(cells);
  gsap.set(cells, { clearProps: "opacity,transform" });
}

export function ProductGrid({ items, state, options, changeId }: ProductGridProps) {
  const gridRef = useRef<HTMLUListElement>(null);
  const firstViewContext = useRef<ReturnType<typeof gsap.context> | null>(null);
  const lastHeight = useRef(0);
  const releaseTimer = useRef(0);
  const userChanged = changeId > 0;
  const firstViewKey = userChanged ? "" : items.map((item) => item.card.handle).join(",");

  // First view: side-in on phones, rise elsewhere, once per card. Re-runs only
  // if the set changes before the visitor touches anything (a filtered URL).
  useEffect(() => {
    const grid = gridRef.current;
    if (userChanged || !grid) return;
    ensureGsap();
    const cells = Array.from(grid.querySelectorAll<HTMLElement>(CELL));
    if (prefersReducedMotion()) {
      markDone(cells);
      return;
    }
    const context = gsap.context(() => {
      const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
      const sideIn = columns === 2 && window.matchMedia(motionMedia.phone).matches;
      const slide = () => window.innerWidth * motionScene.reveal.slideViewportShare;
      const pending = cells.filter((cell) => !cell.hasAttribute(REVEAL_DONE));
      cells.forEach((cell, index) => {
        if (!pending.includes(cell)) return;
        const from = sideIn ? (index % columns === 0 ? "left" : "right") : "up";
        cell.setAttribute(REVEAL_FROM, from);
        gsap.set(cell, {
          opacity: 0,
          x: from === "left" ? -slide() : from === "right" ? slide() : 0,
          y: from === "up" ? px("--motion-distance-rise") : 0,
        });
      });
      ScrollTrigger.batch(pending, {
        start: motionScene.reveal.start,
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            x: 0,
            y: 0,
            duration: seconds("--motion-duration-slow"),
            stagger: seconds("--motion-stagger"),
            ease: easeOut,
            onComplete: () => settle(batch),
          });
        },
      });
      // Web fonts can change card heights after load; re-measure the triggers once.
      document.fonts?.ready.then(() => ScrollTrigger.refresh());
    }, grid);
    firstViewContext.current = context;
    return () => {
      context.revert();
      firstViewContext.current = null;
    };
  }, [firstViewKey, userChanged]);

  // After a visitor change: the new set fades up; nothing slides from the sides.
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!changeId || !grid) return;
    ensureGsap();
    // The first-view reveal is over for good: stop its pending triggers now.
    firstViewContext.current?.revert();
    firstViewContext.current = null;

    if (lastHeight.current) {
      grid.style.minHeight = `${lastHeight.current}px`;
      window.clearTimeout(releaseTimer.current);
      releaseTimer.current = window.setTimeout(() => grid.style.removeProperty("min-height"), ms("--motion-duration-base"));
    }

    const cells = Array.from(grid.querySelectorAll<HTMLElement>(CELL));
    gsap.killTweensOf(cells);
    if (prefersReducedMotion()) {
      settle(cells);
      return;
    }
    const inView = cells.filter((cell) => {
      const box = cell.getBoundingClientRect();
      return box.bottom > 0 && box.top < window.innerHeight;
    });
    settle(cells.filter((cell) => !inView.includes(cell)));
    if (!inView.length) return;

    const duration = seconds("--motion-duration-base");
    // Short stagger, capped so the last card (and its price) is fully shown by 600 ms.
    const cap = (secondsFromMs(motionLimits.maxHiddenMs) - duration) / Math.max(1, inView.length - 1);
    gsap.fromTo(
      inView,
      { opacity: 0, x: 0, y: px("--motion-distance-rise") / 2 },
      {
        opacity: 1,
        y: 0,
        duration,
        stagger: Math.min(seconds("--motion-stagger-min"), cap),
        ease: easeOut,
        onComplete: () => settle(inView),
      },
    );
  }, [changeId]);

  // Remember the natural height of the grid (without any reserved min-height).
  useLayoutEffect(() => {
    const grid = gridRef.current;
    const last = grid?.lastElementChild;
    lastHeight.current = grid && last ? last.getBoundingClientRect().bottom - grid.getBoundingClientRect().top : 0;
  });

  useEffect(() => () => window.clearTimeout(releaseTimer.current), []);

  return (
    <ul ref={gridRef} className={styles.grid} aria-label="Shoes" data-collection-grid="">
      {items.map((item) => (
        <li
          key={item.card.handle}
          className={styles.cell}
          data-grid-cell=""
          data-motion-layer=""
          {...{ [REVEAL_TARGET]: "" }}
        >
          <ProductCard product={item.card} sizes={CARD_SIZES} preferredColour={preferredColour(item, state, options)} />
        </li>
      ))}
    </ul>
  );
}
