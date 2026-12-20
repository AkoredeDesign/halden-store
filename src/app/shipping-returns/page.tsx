/**
 * /shipping-returns (Phase 6a): shipping rates, the free-shipping threshold,
 * sample delivery estimates, returns and the free size exchange. Every value
 * comes from src/data/store.ts; nothing is hard-coded here.
 */
import type { Metadata } from "next";
import { PageIntro } from "@/components/page/PageIntro";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import {
  DELIVERY_ESTIMATES,
  EXPRESS_SHIPPING_RATE,
  FREE_SHIPPING_THRESHOLD,
  FREE_SIZE_EXCHANGE,
  RETURN_WINDOW_DAYS,
  STANDARD_SHIPPING_RATE,
  TAX_NOTE,
} from "@/data/store";
import { formatPrice } from "@/lib/format";
import styles from "@/components/page/Page.module.css";
import { pageMetadata } from "@/lib/metadata";

const threshold = formatPrice(FREE_SHIPPING_THRESHOLD);

export const metadata: Metadata = pageMetadata({
  title: "Shipping and returns",
  description: `Free standard shipping on orders of ${threshold} or more, ${RETURN_WINDOW_DAYS}-day returns and a free size exchange, at the Halden concept store.`,
  path: "/shipping-returns",
});

export default function ShippingReturnsPage() {
  return (
    <div className={`container ${styles.page}`}>
      <PageIntro title="Shipping and returns" eyebrow="Help">
        <p>
          The rules a Halden store would follow. This is a concept store by Ecom Elevate: no order is real, so nothing ships
          and nothing is charged.
        </p>
      </PageIntro>

      <section className={styles.section} aria-labelledby="shipping-title">
        <div className={styles.sectionHead}>
          <h2 id="shipping-title" className={styles.sectionTitle}>
            Shipping
          </h2>
          <p className={styles.sectionText} data-free-shipping="">
            Standard shipping is free on orders of {threshold} or more.
          </p>
        </div>
        <div className={styles.tableWrap} tabIndex={0} role="group" aria-labelledby="shipping-title">
          <table className={styles.table} data-shipping-table="">
            <caption>Shipping methods. Delivery times are samples.</caption>
            <thead>
              <tr>
                <th scope="col">Method</th>
                <th scope="col">Cost</th>
                <th scope="col">Delivery (sample)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Standard</th>
                <td>
                  Free from {threshold}, otherwise {formatPrice(STANDARD_SHIPPING_RATE)}
                </td>
                <td>{DELIVERY_ESTIMATES.standard}</td>
              </tr>
              <tr>
                <th scope="row">Express</th>
                <td>{formatPrice(EXPRESS_SHIPPING_RATE)}</td>
                <td>{DELIVERY_ESTIMATES.express}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className={styles.small}>
          Delivery times are sample estimates for this concept store, not a promise. {TAX_NOTE}
        </p>
      </section>

      <section className={styles.section} aria-labelledby="returns-title">
        <div className={styles.sectionHead}>
          <h2 id="returns-title" className={styles.sectionTitle}>
            Returns
          </h2>
        </div>
        <div className={styles.prose}>
          <p data-returns="">
            Unworn pairs can be returned within {RETURN_WINDOW_DAYS} days of delivery, in their box. Try shoes on indoors, on a
            clean floor, so they stay unworn.
          </p>
          {FREE_SIZE_EXCHANGE ? (
            <>
              <h3>Free size exchange</h3>
              <p data-exchange="">
                If a pair does not fit, you can swap it for another size at no cost, within the same {RETURN_WINDOW_DAYS} days.
              </p>
            </>
          ) : null}
          <p>
            Not sure of your size? The <Link href="/size-guide">size guide</Link> has a calculator and the fit note for every
            shoe.
          </p>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="concept-orders-title">
        <div className={styles.note}>
          <h2 id="concept-orders-title" className={styles.noteTitle}>
            In this concept store
          </h2>
          <p>
            The bag and the checkout work, but no payment is taken and no order is placed, so there is never anything to ship or
            send back.
          </p>
        </div>
      </section>
    </div>
  );
}
