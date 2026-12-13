"use client";
/**
 * Concept order confirmation (Phase 4). Reads the snapshot that "Place
 * concept order" left in this tab's sessionStorage; with no snapshot it
 * sends the visitor to /cart. Nothing was sent anywhere and nothing was
 * charged; the order number is a labelled sample.
 *
 * Motion (feedback layer): the ring scales up and fades in (transform and
 * opacity, slow token), then the tick draws itself (an SVG stroke draw,
 * stroke-dashoffset, slow token, ease-out). The stroke draw is a paint-only
 * exception to "transform and opacity only", named in MOTION.md: it runs once,
 * on a 64 px icon, and was asked for by the Phase 4 brief. Reduced motion:
 * the check is drawn from the start.
 */
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { OrderTotals } from "@/components/cart/OrderTotals";
import { PillLink } from "@/components/ui/PillLink";
import { countryName, SHIPPING_LABELS } from "@/lib/checkout";
import { readOrder } from "@/lib/checkout-store";
import { ConceptNotes } from "./ConceptNotes";
import { OrderLines } from "./OrderLines";
import styles from "./Confirmation.module.css";

export function ConfirmationView() {
  use(browser("The sample order is kept in this browser tab."));
  const router = useRouter();
  const [order] = useState(readOrder);

  useEffect(() => {
    if (!order) router.replace("/cart");
  }, [order, router]);

  if (!order) return <div className={styles.view} data-confirmation-redirect="" />;

  const { details } = order;
  const shippingLabel = SHIPPING_LABELS[details.method];

  return (
    <div className={styles.view} data-confirmation="">
      <div className={styles.hero}>
        <svg className={styles.check} viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false">
          <circle className={styles.ring} cx="32" cy="32" r="30" />
          <path className={styles.tick} d="M20 33.5 28.5 42 45 24" pathLength={1} />
        </svg>
        <h1 className={styles.title}>Thank you</h1>
        <p className={styles.lead}>
          Your concept order is placed. No payment was taken and nothing will ship: this is a sample confirmation.
        </p>
        <dl className={styles.number}>
          <dt>Sample order number</dt>
          <dd data-order-number="">{order.number}</dd>
        </dl>
        <p className={styles.muted}>A sample number, not a real order.</p>
      </div>

      <div className={styles.grid}>
        <section className={styles.card} aria-labelledby="confirmation-order">
          <h2 id="confirmation-order" className={styles.cardTitle}>
            Order summary
          </h2>
          <OrderLines lines={order.lines} />
          <OrderTotals totals={order} shippingLabel={shippingLabel} />
        </section>

        <section className={styles.card} aria-labelledby="confirmation-delivery">
          <h2 id="confirmation-delivery" className={styles.cardTitle}>
            Delivery details
          </h2>
          <address className={styles.address} data-confirmation-address="">
            {details.name}
            <br />
            {details.address1}
            {details.address2 ? (
              <>
                <br />
                {details.address2}
              </>
            ) : null}
            <br />
            {[details.city, details.region, details.postcode].filter(Boolean).join(", ")}
            <br />
            {countryName(details.country)}
          </address>
          <p>
            {shippingLabel} delivery (sample)
            <br />
            {details.email}
          </p>
        </section>
      </div>

      <div className={styles.foot}>
        <PillLink href="/collections/all">Continue shopping</PillLink>
        <ConceptNotes checkoutNote={false} />
      </div>
    </div>
  );
}

/** Server HTML for the confirmation: a reserved height and the no-JavaScript message. */
export function ConfirmationFallback() {
  return (
    <div className={styles.view}>
      <noscript>
        <p className={styles.muted}>This page needs JavaScript, because the sample order is kept in this browser tab.</p>
      </noscript>
    </div>
  );
}
