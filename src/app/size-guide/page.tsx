/**
 * /size-guide (Phase 6a): how to measure, a foot-length calculator, the size
 * chart (EU 40 to 46 with foot length and approximate UK and US sizes, from
 * src/data/sizes.ts), fit by shoe (every product's fit note from
 * src/data/products.ts, anchor #fit-notes for the footer link) and the
 * exchange and returns rules from src/data/store.ts. Nothing is hard-coded.
 */
import type { Metadata } from "next";
import { PageIntro } from "@/components/page/PageIntro";
import { RevealScope } from "@/components/page/RevealScope";
import { MeasureSteps } from "@/components/size-guide/MeasureSteps";
import { SizeCalculator } from "@/components/size-guide/SizeCalculator";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { getCollection } from "@/data/collections";
import { products } from "@/data/products";
import { euSizes, sizeChart } from "@/data/sizes";
import { FREE_SIZE_EXCHANGE, RETURN_WINDOW_DAYS } from "@/data/store";
import { cmToInches } from "@/lib/size-calculator";
import guideStyles from "@/components/size-guide/SizeGuide.module.css";
import styles from "@/components/page/Page.module.css";

const firstSize = euSizes[0];
const lastSize = euSizes[euSizes.length - 1];

export const metadata: Metadata = {
  title: "Size guide | Halden",
  description: `Halden shoes come in EU ${firstSize} to ${lastSize}. How to measure your foot, a size calculator, the size chart with UK and US sizes, and the fit of every shoe.`,
};

export default function SizeGuidePage() {
  return (
    <div className={`container ${styles.page}`}>
      <PageIntro title="Size guide" eyebrow="Size and fit">
        <p>
          Every Halden shoe comes in whole EU sizes, {firstSize} to {lastSize}. Measure your foot, find your size, then check the
          fit note for the style you like.
        </p>
      </PageIntro>

      <RevealScope as="section" className={styles.section} aria-labelledby="measure-title">
        <div className={styles.sectionHead}>
          <h2 id="measure-title" className={styles.sectionTitle}>
            How to measure your foot
          </h2>
          <p className={styles.sectionText}>You need a sheet of paper, a pencil and a ruler or tape measure.</p>
        </div>
        <MeasureSteps />
      </RevealScope>

      <section className={styles.section} aria-labelledby="calculator-title">
        <div className={styles.sectionHead}>
          <h2 id="calculator-title" className={styles.sectionTitle}>
            Find your size
          </h2>
          <p className={styles.sectionText}>
            Enter the length of your longer foot. Between two sizes, the calculator suggests the larger one.
          </p>
        </div>
        <SizeCalculator />
      </section>

      <section className={styles.section} aria-labelledby="chart-title">
        <div className={styles.sectionHead}>
          <h2 id="chart-title" className={styles.sectionTitle}>
            Size chart
          </h2>
          <p className={styles.sectionText}>
            Foot length is the longest foot each size fits. UK and US sizes and foot lengths are approximate, standard
            conversions.
          </p>
        </div>
        <div className={styles.tableWrap} tabIndex={0} role="group" aria-labelledby="chart-title">
          <table className={styles.table} data-size-chart="">
            <caption>Men&rsquo;s sizes, approximate</caption>
            <thead>
              <tr>
                <th scope="col">EU</th>
                <th scope="col">Foot (cm)</th>
                <th scope="col">Foot (in)</th>
                <th scope="col">UK</th>
                <th scope="col">US</th>
              </tr>
            </thead>
            <tbody>
              {sizeChart.map((row) => (
                <tr key={row.eu}>
                  <th scope="row">{row.eu}</th>
                  <td>{row.footCm.toFixed(1)}</td>
                  <td>{cmToInches(row.footCm).toFixed(1)}</td>
                  <td>{row.uk}</td>
                  <td>{row.us}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="fit-notes" className={styles.section} aria-labelledby="fit-title">
        <div className={styles.sectionHead}>
          <h2 id="fit-title" className={styles.sectionTitle}>
            Fit by shoe
          </h2>
          <p className={styles.sectionText}>The fit note for every style, as on its product page.</p>
        </div>
        <div className={styles.tableWrap} tabIndex={0} role="group" aria-labelledby="fit-title">
          <table className={styles.table} data-fit-table="">
            <caption>Fit notes for all {products.length} shoes</caption>
            <thead>
              <tr>
                <th scope="col">Shoe</th>
                <th scope="col">Collection</th>
                <th scope="col">Fit</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.handle} data-fit-row={product.handle}>
                  <th scope="row">
                    <Link href={`/products/${product.handle}`} className={guideStyles.shoeLink}>
                      {product.title}
                    </Link>
                  </th>
                  <td>{getCollection(product.collection).title}</td>
                  <td>{product.fitNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="exchange-title">
        <div className={styles.note}>
          <h2 id="exchange-title" className={styles.noteTitle}>
            {FREE_SIZE_EXCHANGE ? "Free size exchange" : `${RETURN_WINDOW_DAYS}-day returns`}
          </h2>
          <p data-exchange-note="">
            {FREE_SIZE_EXCHANGE ? "If a pair does not fit, you can swap it for another size at no cost. " : ""}
            Unworn pairs can be returned within {RETURN_WINDOW_DAYS} days. In this concept store no order is real, so nothing is
            ever sent back.
          </p>
          <p>
            <Link href="/shipping-returns" className={styles.link}>
              Shipping and returns
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
