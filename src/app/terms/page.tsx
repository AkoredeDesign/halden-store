/**
 * /terms (Phase 6a): a short, plain-language concept version. No real sales,
 * so the terms say what the site is and is not.
 */
import type { Metadata } from "next";
import { PageIntro } from "@/components/page/PageIntro";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { CONCEPT_NOTICE } from "@/data/store";
import styles from "@/components/page/Page.module.css";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Terms",
  description: "Terms for the Halden concept store by Ecom Elevate: a demonstration store with no real products, orders or payments.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <div className={`container ${styles.page}`}>
      <PageIntro title="Terms" eyebrow="Concept store">
        <p>Plain terms for a store that sells nothing.</p>
      </PageIntro>
      <div className={styles.prose}>
        <h2>What this site is</h2>
        <p>
          Halden is a concept store by Ecom Elevate. It shows store design and motion on a working storefront. The brand, the
          products, the prices, the stock and the reviews are invented.
        </p>

        <h2>No sales</h2>
        <p>
          Nothing on this site is for sale. The bag and the checkout work so you can try them, but no payment is taken, no
          contract is made and no order is placed. Shipping, returns and exchange rules describe how a store like this would
          work.
        </p>

        <h2>Please do not enter real details</h2>
        <p>
          The forms work in your browser only and send nothing, but there is no reason to use real personal details. Invented
          ones work just as well. See <Link href="/privacy">Privacy</Link> for what stays in your browser.
        </p>

        <h2>Content</h2>
        <p>
          Text, layout and illustrations are part of the concept and may change at any time. Any likeness to a real brand or
          product is not intended.
        </p>

        <p className={styles.small}>{CONCEPT_NOTICE}</p>
      </div>
    </div>
  );
}
