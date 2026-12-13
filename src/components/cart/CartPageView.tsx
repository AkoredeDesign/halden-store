"use client";
/**
 * The /cart page body (Phase 4). The bag lives in this browser
 * (localStorage), so this renders in the browser only (`use(browser())`, see
 * the Next 16 guide "Rendering components only in the browser"): the server
 * HTML holds CartPageFallback, with the same heading and a reserved height, so
 * nothing shifts when the bag appears. Without JavaScript the fallback says,
 * calmly, that the bag needs JavaScript.
 *
 * Same lines and controls as the drawer, the free-shipping bar, an order
 * summary with Standard shipping, and "Checkout". Empty state with a link to
 * every shoe.
 */
import { use, useRef } from "react";
import { browser } from "react-dom";
import { PillLink } from "@/components/ui/PillLink";
import { storePolicies } from "@/data/store";
import { useAnnouncer } from "@/lib/use-announcer";
import { CartLines } from "./CartLines";
import { useCart } from "./CartProvider";
import { FreeShippingBar } from "./FreeShippingBar";
import { OrderTotals } from "./OrderTotals";
import styles from "./CartPage.module.css";

export function CartPageView() {
  use(browser("The bag is stored in this browser."));
  const { items, totals } = useCart();
  const [message, announce] = useAnnouncer();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const empty = items.length === 0;

  return (
    <div className={styles.view} data-cart-page="">
      <h1 ref={headingRef} className={styles.title} tabIndex={-1}>
        Your bag
      </h1>

      {empty ? (
        <div className={styles.empty} data-cart-empty="">
          <p className={styles.emptyTitle}>Your bag is empty.</p>
          <p className={styles.muted}>Shoes you add will show here.</p>
          <PillLink href="/collections/all">Shop all shoes</PillLink>
        </div>
      ) : (
        <div className={styles.layout}>
          <section className={styles.lines} aria-labelledby="cart-lines-title">
            <h2 id="cart-lines-title" className="visually-hidden">
              Pairs in your bag
            </h2>
            <FreeShippingBar totals={totals} />
            <CartLines items={items} announce={announce} emptyFocusRef={headingRef} variant="page" />
          </section>

          <aside className={styles.summary} aria-labelledby="cart-summary-title">
            <h2 id="cart-summary-title" className={styles.summaryTitle}>
              Order summary
            </h2>
            <OrderTotals totals={totals} shippingLabel="Standard" />
            {totals.availableCount > 0 ? (
              <PillLink href="/checkout" className={styles.checkout}>
                Checkout
              </PillLink>
            ) : (
              <p className={styles.muted}>Nothing in the bag can be ordered right now.</p>
            )}
            <ul className={styles.policies}>
              {Object.values(storePolicies).map((policy) => (
                <li key={policy}>{policy}</li>
              ))}
            </ul>
          </aside>
        </div>
      )}

      <p className="visually-hidden" role="status" data-cart-status="">
        {message}
      </p>
    </div>
  );
}

/** Server HTML for /cart: the heading, a reserved height, and the no-JavaScript message. */
export function CartPageFallback() {
  return (
    <div className={styles.view}>
      <h1 className={styles.title}>Your bag</h1>
      <noscript>
        <p className={styles.noscript}>
          Your bag is kept in this browser and needs JavaScript to show. Turn JavaScript on to see it and check out.
        </p>
      </noscript>
    </div>
  );
}
