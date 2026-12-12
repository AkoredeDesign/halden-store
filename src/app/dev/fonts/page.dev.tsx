import type { Metadata } from "next";
import { activePairingLabel } from "@/styles/fonts";
import * as pairingA from "@/styles/fonts/pairing-a";
import * as pairingB from "@/styles/fonts/pairing-b";
import * as pairingC from "@/styles/fonts/pairing-c";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Fonts (dev)" };

const pairings = [pairingA, pairingB, pairingC];

export default function FontsPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>Development only</p>
        <h1 className={styles.title}>Font pairings</h1>
        <p className={styles.lede}>
          The same sample in each pairing. Active in the app: {activePairingLabel}. To switch, change the one import
          in src/styles/fonts.ts.
        </p>
      </header>

      <div className={styles.grid}>
        {pairings.map((pairing) => (
          <section
            key={pairing.label}
            className={`${styles.sample} ${pairing.heading.variable} ${pairing.body.variable}`}
            aria-label={`Pairing ${pairing.label}`}
          >
            <p className={styles.pairLabel}>
              {pairing.label}
              {pairing.label === activePairingLabel ? " (active)" : ""}
            </p>
            <p className={styles.hero}>Soft suede, made to wear in.</p>
            <div className={styles.product}>
              <p className={styles.productTitle}>Ashby</p>
              <p className={styles.tagline}>Suede upper on a gum rubber cupsole.</p>
              <p className={styles.price}>$129.00</p>
            </div>
            <p className={styles.body}>
              A low court shoe in soft suede, set on a gum rubber cupsole. A cream leather tab finishes the heel. True
              to size, EU 40 to 46.
            </p>
            <button type="button" className={styles.button}>
              Add to bag
            </button>
          </section>
        ))}
      </div>
    </div>
  );
}
