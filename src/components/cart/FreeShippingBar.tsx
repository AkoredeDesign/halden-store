"use client";
/**
 * Free-shipping progress (feedback layer). The fill is a scaleX transform that
 * eases out (slow token) whenever the subtotal changes, and fills from empty
 * when `active` turns on (the drawer opening, the cart page loading). The
 * text says how far is left, or that free shipping is unlocked. The bar itself
 * is decorative; the text carries the information.
 * Reduced motion: the fill jumps to its value.
 */
import { useEffect, useState, type CSSProperties } from "react";
import { fromCents, type CartTotals } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import styles from "./FreeShippingBar.module.css";

interface FreeShippingBarProps {
  totals: CartTotals;
  /** While false the fill rests at 0, so it fills when this turns on. */
  active?: boolean;
}

export function FreeShippingBar({ totals, active = true }: FreeShippingBarProps) {
  const target = active ? totals.freeShippingProgress : 0;
  const [shown, setShown] = useState(0);

  // One frame later, so the transition runs from the value already painted.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(target));
    return () => cancelAnimationFrame(frame);
  }, [target]);

  const unlocked = totals.freeShippingRemainingCents === 0;
  return (
    <div className={styles.wrap} data-free-shipping="">
      <p className={styles.text} data-free-shipping-text="">
        {unlocked
          ? "Free shipping unlocked"
          : `${formatPrice(fromCents(totals.freeShippingRemainingCents))} away from free shipping`}
      </p>
      <div className={styles.track} aria-hidden="true">
        <span
          className={styles.fill}
          data-free-shipping-fill=""
          data-progress={target}
          style={{ "--progress": shown } as CSSProperties}
        />
      </div>
    </div>
  );
}
