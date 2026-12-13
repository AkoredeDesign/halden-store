"use client";
/**
 * Checkout order summary. Phones and tablets: collapsed at the top of the
 * page behind a "Show order summary" button with the total (aria-expanded);
 * the panel fades in when opened (opacity, base token). From 1024 px: always
 * open, in a sticky right column, and the button is hidden.
 */
import { useState } from "react";
import { OrderTotals } from "@/components/cart/OrderTotals";
import { fromCents, type CartTotals } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { OrderLines, type OrderLine } from "./OrderLines";
import styles from "./CheckoutSummary.module.css";

interface CheckoutSummaryProps {
  lines: readonly OrderLine[];
  totals: Pick<CartTotals, "subtotalCents" | "shippingCents" | "totalCents">;
  shippingLabel: string;
  /** Sold-out pairs left out of the order. */
  excludedCount: number;
}

export function CheckoutSummary({ lines, totals, shippingLabel, excludedCount }: CheckoutSummaryProps) {
  const [open, setOpen] = useState(false);
  return (
    <aside className={styles.summary} aria-labelledby="checkout-summary-title" data-open={open} data-checkout-summary="">
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls="checkout-summary-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <span className={styles.toggleLabel}>
          {open ? "Hide order summary" : "Show order summary"}
          <svg className={styles.chevron} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
            <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className={styles.toggleTotal}>{formatPrice(fromCents(totals.totalCents))}</span>
      </button>
      <div id="checkout-summary-panel" className={styles.panel}>
        <h2 id="checkout-summary-title" className={styles.title}>
          Order summary
        </h2>
        <OrderLines lines={lines} />
        {excludedCount > 0 ? (
          <p className={styles.muted}>
            {excludedCount === 1 ? "1 sold-out pair is" : `${excludedCount} sold-out pairs are`} not included.
          </p>
        ) : null}
        <OrderTotals totals={totals} shippingLabel={shippingLabel} />
      </div>
    </aside>
  );
}
