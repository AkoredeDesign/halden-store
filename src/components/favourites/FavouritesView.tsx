"use client";
/**
 * The /favourites list (Phase 6b). Favourites live in this browser
 * (localStorage, src/lib/favourites-store.ts; nothing is sent anywhere), so
 * the list renders in the browser only (`use(browser())`, as /cart); the
 * server HTML holds FavouritesFallback with the same reserved height.
 *
 * Each saved shoe is a normal product card in its saved colour, linking to
 * its product page (adding to the bag needs a size, so there is no quick
 * add). The heart removes it: the card fades and shrinks a little, then
 * leaves (base token; at once under reduced motion). Unknown products are
 * dropped silently by sanitizeFavourites on load.
 */
import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { ProductCard } from "@/components/product/ProductCard";
import { PillLink } from "@/components/ui/PillLink";
import type { CardProduct } from "@/lib/card-product";
import { useFavourites } from "@/lib/favourites-store";
import { ms } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reveal";
import type { ColourHandle } from "@/types";
import styles from "@/components/page/CardGrid.module.css";

interface FavouritesViewProps {
  products: readonly CardProduct[];
  collections: readonly { handle: string; title: string }[];
}

interface Shown {
  card: CardProduct;
  colour: ColourHandle | undefined;
}

interface Row extends Shown {
  leaving: boolean;
}

export function FavouritesView({ products, collections }: FavouritesViewProps) {
  use(browser("Favourites are stored in this browser."));
  const items = useFavourites();
  const saved: Shown[] = items.flatMap((item) => {
    const card = products.find((product) => product.handle === item.handle);
    return card ? [{ card, colour: item.colour || undefined }] : [];
  });

  // Rows in saved order. A card removed a moment ago stays, marked leaving,
  // in its old place until its exit has played (adjusted during render, so
  // the list never lags a frame behind the store).
  const key = saved.map((item) => `${item.card.handle}:${item.colour ?? ""}`).join(",");
  const [state, setState] = useState<{ key: string; rows: Row[] }>(() => ({ key, rows: saved.map((item) => ({ ...item, leaving: false })) }));
  if (state.key !== key) {
    const reduced = prefersReducedMotion();
    const rows: Row[] = [];
    for (const row of state.rows) {
      const now = saved.find((item) => item.card.handle === row.card.handle);
      if (now) rows.push({ ...now, leaving: false });
      else if (!reduced) rows.push({ ...row, leaving: true });
    }
    for (const item of saved) if (!rows.some((row) => row.card.handle === item.card.handle)) rows.push({ ...item, leaving: false });
    setState({ key, rows });
  }
  const rows = state.rows;
  const hasLeaving = rows.some((row) => row.leaving);
  useEffect(() => {
    if (!hasLeaving) return;
    // The pressed heart left with its card: keep focus on the list (next saved heart, or the heading).
    if (document.activeElement === document.body || document.activeElement?.closest("[data-leaving]")) {
      const next = document.querySelector<HTMLElement>("[data-favourite]:not([data-leaving]) [data-favourite-button]");
      (next ?? document.querySelector<HTMLElement>("main h1"))?.focus();
    }
    const timer = window.setTimeout(
      () => setState((current) => ({ ...current, rows: current.rows.filter((row) => !row.leaving) })),
      ms("--motion-duration-base"),
    );
    return () => window.clearTimeout(timer);
  }, [hasLeaving, key]);

  return (
    <div className={styles.view} data-favourites-page="">
      {rows.length === 0 ? (
        <div className={styles.empty} data-favourites-empty="">
          <p className={styles.emptyTitle}>No favourites yet.</p>
          <p className={styles.emptyText}>Tap the heart on any shoe to keep it here. Favourites stay in this browser only.</p>
          <ul className={styles.links}>
            {collections.map((collection) => (
              <li key={collection.handle}>
                <PillLink href={`/collections/${collection.handle}`} variant="outline">
                  {collection.title}
                </PillLink>
              </li>
            ))}
            <li>
              <PillLink href="/collections/all">Shop all shoes</PillLink>
            </li>
          </ul>
        </div>
      ) : (
        <>
          <p className={styles.count} data-favourites-count="">
            {saved.length} {saved.length === 1 ? "shoe" : "shoes"} saved in this browser.
          </p>
          <h2 className="visually-hidden">Saved shoes</h2>
          <ul className={styles.grid} data-favourites-grid="">
            {rows.map((item) => {
              const isLeaving = item.leaving;
              return (
                <li
                  key={item.card.handle}
                  className={isLeaving ? styles.leaving : undefined}
                  data-favourite={item.card.handle}
                  data-leaving={isLeaving || undefined}
                  inert={isLeaving}
                >
                  <ProductCard
                    product={item.card}
                    preferredColour={item.colour}
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, calc(50vw - 26px)"
                  />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}


/** Server HTML for /favourites: a reserved height and the no-JavaScript message. */
export function FavouritesFallback() {
  return (
    <div className={styles.view}>
      <noscript>
        <p className={styles.emptyText}>Favourites are kept in this browser and need JavaScript to show.</p>
      </noscript>
    </div>
  );
}
