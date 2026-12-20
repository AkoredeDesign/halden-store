"use client";
/**
 * The rows under the product: "Complete the look" (the one pairing from
 * another collection) and "Recently viewed" (from the browser, newest first,
 * without the product on screen, at most six, not rendered when empty).
 * Cards are the shared ProductCard; no GSAP.
 */
import { useEffect, useMemo } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import type { CardProduct } from "@/lib/card-product";
import { RECENTLY_VIEWED_MAX, recentlyViewedStore, recordView } from "@/lib/recently-viewed-store";
import type { ProductHandle } from "@/types";
import styles from "./ProductRows.module.css";

const CARD_SIZES = "(min-width: 1280px) 300px, (min-width: 768px) 33vw, calc(50vw - 28px)";

export function CompleteTheLook({ card }: { card: CardProduct }) {
  return (
    <section className={styles.section} aria-labelledby="complete-the-look">
      <h2 id="complete-the-look" className={styles.title}>
        Complete the look
      </h2>
      <ul className={styles.grid}>
        <li>
          <ProductCard product={card} sizes={CARD_SIZES} />
        </li>
      </ul>
    </section>
  );
}

export function RecentlyViewed({ current, cards }: { current: ProductHandle; cards: readonly CardProduct[] }) {
  const stored = recentlyViewedStore.useValue();

  useEffect(() => {
    recordView(current);
  }, [current]);

  const shown = useMemo(() => {
    const byHandle = new Map(cards.map((card) => [card.handle, card]));
    return stored
      .filter((handle) => handle !== current)
      .flatMap((handle) => byHandle.get(handle) ?? [])
      .slice(0, RECENTLY_VIEWED_MAX);
  }, [stored, cards, current]);

  if (!shown.length) return null;

  return (
    <section className={styles.section} aria-labelledby="recently-viewed" data-recently-viewed="">
      <h2 id="recently-viewed" className={styles.title}>
        Recently viewed
      </h2>
      <ul className={`${styles.grid} ${styles.wide}`}>
        {shown.map((card) => (
          <li key={card.handle}>
            <ProductCard product={card} sizes={CARD_SIZES} />
          </li>
        ))}
      </ul>
    </section>
  );
}
