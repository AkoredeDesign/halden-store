"use client";
/**
 * Cart drawer (feedback layer; MOTION.md "Cart drawer"). A right-side panel up
 * to 420 px wide, opened by the header bag button and after an add to bag.
 *
 * - Motion: the backdrop fades, the panel slides in with ease-out (base
 *   token), the lines stagger in (70 ms token, slow token, capped at 6
 *   steps), the free-shipping bar fills with ease-out. Transform and opacity
 *   only. Reduced motion: no slide and no stagger; the drawer fades.
 * - Modal dialog (src/lib/use-modal.ts): focus moves to the close button, Tab
 *   stays inside, Escape closes, the page cannot scroll, focus returns to the
 *   opener (the bag button or the add-to-bag button). aria-modal.
 * - Links inside (Checkout, View bag, a product) close it without returning
 *   focus, so the page change can move focus to the new page.
 * - Quantity changes and removals are announced in a polite live region.
 * - No JavaScript: never shown; the bag link goes to /cart.
 */
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type RefObject } from "react";
import { CloseIcon } from "@/components/header/icons";
import { PillLink } from "@/components/ui/PillLink";
import { fromCents } from "@/lib/cart";
import { cartDrawerOpener, closeCartDrawer, useCartDrawerOpen } from "@/lib/cart-ui";
import { formatPrice } from "@/lib/format";
import { useAnnouncer } from "@/lib/use-announcer";
import { useModal } from "@/lib/use-modal";
import { TAX_NOTE } from "@/data/store";
import { CartLines } from "./CartLines";
import { useCart } from "./CartProvider";
import { FreeShippingBar } from "./FreeShippingBar";
import styles from "./CartDrawer.module.css";

const close = () => closeCartDrawer();
const closeForNavigation = () => closeCartDrawer({ returnFocus: false });

export function CartDrawer() {
  const open = useCartDrawerOpen();
  const pathname = usePathname();
  const { items, totals } = useCart();
  const [message, announce] = useAnnouncer();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Read at close time: whoever opened the drawer last gets focus back.
  const [returnFocusRef] = useState<RefObject<HTMLElement | null>>(() => ({
    get current() {
      return cartDrawerOpener();
    },
  }));
  useModal({ open, panelRef, initialFocusRef: closeRef, returnFocusRef, onClose: close });

  // A page change (including Back) closes it.
  useEffect(() => closeForNavigation(), [pathname]);

  const empty = items.length === 0;

  return (
    <div className={styles.root} data-open={open} inert={!open} data-js-only="" data-cart-drawer="">
      <div className={styles.backdrop} onClick={close} aria-hidden="true" />
      <div
        ref={panelRef}
        id="cart-drawer"
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
      >
        <div className={styles.head}>
          <h2 ref={titleRef} id="cart-drawer-title" className={styles.title} tabIndex={-1}>
            Your bag
            {totals.count > 0 ? (
              <span className={styles.count}>
                {" "}
                ({totals.count} {totals.count === 1 ? "pair" : "pairs"})
              </span>
            ) : null}
          </h2>
          <button ref={closeRef} type="button" className={styles.close} onClick={close}>
            <CloseIcon />
            <span className="visually-hidden">Close bag</span>
          </button>
        </div>

        {empty ? (
          <div className={styles.empty} data-cart-empty="">
            <p className={styles.emptyTitle}>Your bag is empty.</p>
            <p className={styles.muted}>Shoes you add will show here.</p>
            <PillLink href="/collections/all" onClick={closeForNavigation}>
              Shop all shoes
            </PillLink>
          </div>
        ) : (
          <>
            <div className={styles.shipping}>
              <FreeShippingBar totals={totals} active={open} />
            </div>
            <div className={styles.body}>
              <CartLines
                items={items}
                announce={announce}
                emptyFocusRef={titleRef}
                onNavigate={closeForNavigation}
                variant="drawer"
              />
            </div>
            <div className={styles.foot}>
              <p className={styles.subtotal}>
                <span>Subtotal</span>
                <span className={styles.amount} data-subtotal="">
                  {formatPrice(fromCents(totals.subtotalCents))}
                </span>
              </p>
              <p className={styles.muted}>Shipping is added at checkout. {TAX_NOTE}</p>
              <div className={styles.actions}>
                {totals.availableCount > 0 ? (
                  <PillLink href="/checkout" className={styles.action} onClick={closeForNavigation}>
                    Checkout
                  </PillLink>
                ) : (
                  <p className={styles.muted}>Nothing in the bag can be ordered right now.</p>
                )}
                <PillLink href="/cart" variant="outline" className={styles.action} onClick={closeForNavigation}>
                  View bag
                </PillLink>
                <button type="button" className={styles.continue} onClick={close}>
                  Continue shopping
                </button>
              </div>
            </div>
          </>
        )}

        <p className="visually-hidden" role="status" data-cart-status="">
          {message}
        </p>
      </div>
    </div>
  );
}
