import type { Metadata } from "next";
import { getProductImage } from "@/lib/images";
import { activeFontLabel } from "@/styles/fonts";
import { round2Options, type Round2Option } from "./round-2";
import { WordmarkCandidates } from "./WordmarkCandidates";
import { wordmarkCandidates } from "./wordmark-fonts";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Fonts (dev)" };

const optionClass: Record<Round2Option["id"], string> = {
  site: styles.optionSite,
  a: styles.optionA,
  c: styles.optionC,
};

/** One sample of real Halden content, at desktop or phone sizes, on the page colour or the hero gradient. */
function Sample({ size, surface }: { size: "desktop" | "phone"; surface: "page" | "hero" }) {
  return (
    <div
      className={`${styles.frame} ${size === "phone" ? styles.phone : styles.desktop} ${
        surface === "hero" ? styles.onHero : styles.onPage
      }`}
    >
      <p className={styles.frameLabel}>
        {size === "phone" ? "Phone, 390" : "Desktop"} · {surface === "hero" ? "hero gradient" : "oatmeal page"}
      </p>
      <p className={styles.r2Hero}>Soft suede, made to wear in.</p>
      <p className={styles.r2Section}>Three collections</p>
      <div className={styles.r2Product}>
        <p className={styles.r2ProductTitle}>Ashby</p>
        <p className={styles.r2Price}>$129</p>
      </div>
      <div className={styles.r2Card}>
        <p className={styles.r2CardTitle}>Ashby</p>
        <p className={styles.r2CardPrice}>$129</p>
      </div>
      <p className={styles.r2Body}>
        A low court shoe in soft suede, set on a gum rubber cupsole. A cream leather tab finishes the heel. True to
        size, EU 40 to 46.
      </p>
      <button type="button" className={styles.r2Button}>
        Add to bag
      </button>
    </div>
  );
}

export default function FontsPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>Development only</p>
        <h1 className={styles.title}>Font samples</h1>
        <p className={styles.lede}>
          First the wordmark candidates (Phase 7b step 5), then round 2: the active font and two experiments on the same Halden content, on the oatmeal page and on the hero gradient,
          at desktop and phone sizes. The display family appears only at 28 px and above (hero, section heading,
          product page name); the card name below it is the body family in semibold. Active in the app:{" "}
          {activeFontLabel}. Nothing here changes the site&rsquo;s fonts.
        </p>
      </header>

      <WordmarkCandidates
        candidates={wordmarkCandidates}
        image={getProductImage("ashby", "stone", "hero")}
        imageAlt="Ashby court shoe in Stone suede, three-quarter view"
      />

      <div className={styles.round2}>
        {round2Options.map((option) => (
          <section
            key={option.id}
            className={`${styles.option} ${option.fontClasses} ${optionClass[option.id]}`}
            aria-labelledby={`round2-${option.id}`}
          >
            <div className={styles.optionHead}>
              <h2 id={`round2-${option.id}`} className={styles.optionTitle}>
                {option.label}
              </h2>
              <p className={styles.optionNote}>{option.note}</p>
              <p className={styles.desktopNote}>Desktop samples show at 1024 px and wider.</p>
            </div>
            <div className={styles.optionGrid}>
              <Sample size="desktop" surface="page" />
              <Sample size="phone" surface="page" />
              <Sample size="desktop" surface="hero" />
              <Sample size="phone" surface="hero" />
            </div>
          </section>
        ))}
      </div>

    </div>
  );
}
