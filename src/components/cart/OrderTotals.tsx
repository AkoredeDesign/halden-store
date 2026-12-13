/**
 * Subtotal, shipping and total, for the /cart page and the checkout summary.
 * Sold-out lines are already left out of the totals (src/lib/cart.ts). The
 * tax note is said here once.
 */
import { TAX_NOTE } from "@/data/store";
import { fromCents, type CartTotals } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import styles from "./OrderTotals.module.css";

interface OrderTotalsProps {
  totals: Pick<CartTotals, "subtotalCents" | "shippingCents" | "totalCents">;
  /** e.g. "Standard" or "Express (sample)". */
  shippingLabel: string;
}

const price = (cents: number) => formatPrice(fromCents(cents));

export function OrderTotals({ totals, shippingLabel }: OrderTotalsProps) {
  return (
    <div className={styles.wrap} data-order-totals="">
      <dl className={styles.rows}>
        <div className={styles.row}>
          <dt>Subtotal</dt>
          <dd data-subtotal="">{price(totals.subtotalCents)}</dd>
        </div>
        <div className={styles.row}>
          <dt>Shipping ({shippingLabel})</dt>
          <dd data-shipping="">{totals.subtotalCents > 0 && totals.shippingCents === 0 ? "Free" : price(totals.shippingCents)}</dd>
        </div>
        <div className={`${styles.row} ${styles.total}`}>
          <dt>Total</dt>
          <dd data-total="">{price(totals.totalCents)}</dd>
        </div>
      </dl>
      <p className={styles.note} data-tax-note="">
        {TAX_NOTE}
      </p>
    </div>
  );
}
