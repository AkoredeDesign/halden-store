"use client";
/**
 * Product grid: 2 columns on phones, 3 on tablets and desktops, 4 on wide
 * screens. Cards are the Phase 1 ProductCard. While a colour filter is on,
 * each card shows that colour's image.
 */
import { ProductCard } from "@/components/product/ProductCard";
import { preferredColour, type CollectionItem, type FilterOptions, type FilterState } from "@/lib/collection-filter";
import styles from "./ProductGrid.module.css";

interface ProductGridProps {
  items: readonly CollectionItem[];
  state: FilterState;
  options: FilterOptions;
  /** Bumped on every user change to the filters or sort. */
  changeId: number;
}

const CARD_SIZES = "(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw";

export function ProductGrid({ items, state, options }: ProductGridProps) {
  return (
    <ul className={styles.grid} aria-label="Shoes">
      {items.map((item) => (
        <li key={item.card.handle} className={styles.cell}>
          <ProductCard product={item.card} sizes={CARD_SIZES} preferredColour={preferredColour(item, state, options)} />
        </li>
      ))}
    </ul>
  );
}
