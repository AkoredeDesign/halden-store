import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { motionTokens } from "@/lib/motion";
import { TokenValue } from "../_components/TokenValue";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Tokens (dev)" };

const palette = ["oatmeal", "sand", "stone", "cork", "cognac", "espresso", "umber"].map((name) => `--palette-${name}`);

const semantic = [
  "--color-page",
  "--color-surface",
  "--color-surface-raised",
  "--color-border",
  "--color-text",
  "--color-text-muted",
  "--color-accent",
  "--color-accent-contrast",
  "--color-tile-court",
  "--color-tile-loafer",
  "--color-tile-cork",
  "--color-dark-bg",
  "--color-dark-text",
  "--color-focus-ring",
  "--color-focus-ring-on-dark",
];

const typeScale = ["display", "4xl", "3xl", "2xl", "xl", "lg", "md", "base", "sm", "xs"].map((step) => `--font-size-${step}`);
const radii = ["--radius-pill", "--radius-20", "--radius-28", "--radius-36"];
const spacing = ["1", "2", "3", "4", "5", "6", "8", "10", "12", "16", "20", "24", "32"].map((step) => `--space-${step}`);
const durations = Object.keys(motionTokens).filter((name) => name.includes("duration") || name.includes("stagger"));
const easings = Object.keys(motionTokens).filter((name) => name.includes("ease"));

function vars(entries: Record<string, string>): CSSProperties {
  return entries as CSSProperties;
}

export default function TokensPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>Development only</p>
        <h1 className={styles.title}>Design tokens</h1>
        <p className={styles.lede}>
          Every value on this page is read from src/styles/tokens.css and src/lib/motion.ts. Components use the
          semantic tokens only.
        </p>
      </header>

      <section className={styles.section} aria-labelledby="palette">
        <h2 id="palette" className={styles.heading}>Raw palette</h2>
        <ul className={styles.swatches}>
          {palette.map((name) => (
            <li key={name} className={styles.swatch}>
              <span className={styles.chip} style={vars({ "--swatch": `var(${name})` })} />
              <span className={styles.name}>{name}</span>
              <TokenValue name={name} />
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="semantic">
        <h2 id="semantic" className={styles.heading}>Semantic colour</h2>
        <ul className={styles.swatches}>
          {semantic.map((name) => (
            <li key={name} className={styles.swatch}>
              <span className={styles.chip} style={vars({ "--swatch": `var(${name})` })} />
              <span className={styles.name}>{name}</span>
              <TokenValue name={name} />
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="type">
        <h2 id="type" className={styles.heading}>Type scale</h2>
        <ul className={styles.list}>
          {typeScale.map((name, index) => (
            <li key={name} className={styles.typeRow}>
              <span className={styles.name}>{name}</span>
              <span
                className={index < 5 ? styles.sampleSerif : styles.sampleSans}
                style={vars({ "--sample-size": `var(${name})` })}
              >
                {index < 5 ? "Suede, softly worn" : "Suede upper, gum rubber cupsole"}
              </span>
            </li>
          ))}
          <li className={styles.typeRow}>
            <span className={styles.name}>tabular figures</span>
            <span className={styles.price}>$109.00 · $129.00 · $215.00 · EU 40 41 42 43 44 45 46</span>
          </li>
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="radius">
        <h2 id="radius" className={styles.heading}>Radius and shadow</h2>
        <ul className={styles.shapes}>
          {radii.map((name) => (
            <li key={name} className={styles.shapeItem}>
              <span className={styles.shape} style={vars({ "--shape-radius": `var(${name})` })} />
              <span className={styles.name}>{name}</span>
            </li>
          ))}
          <li className={styles.shapeItem}>
            <span className={`${styles.shape} ${styles.shadowDemo}`} tabIndex={0} aria-label="Hover shadow demo" />
            <span className={styles.name}>--shadow-hover (hover or focus)</span>
          </li>
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="spacing">
        <h2 id="spacing" className={styles.heading}>Spacing (4 px scale)</h2>
        <ul className={styles.list}>
          {spacing.map((name) => (
            <li key={name} className={styles.spaceRow}>
              <span className={styles.name}>{name}</span>
              <span className={styles.spaceBar} style={vars({ "--space-demo": `var(${name})` })} />
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="motion">
        <h2 id="motion" className={styles.heading}>Motion</h2>
        <p className={styles.lede}>Hover or focus the track to run each duration with the ease-out curve.</p>
        <ul className={styles.list}>
          {durations.map((name) => (
            <li key={name} className={styles.motionRow}>
              <span className={styles.name}>{name}</span>
              <code>{motionTokens[name as keyof typeof motionTokens]}</code>
              <span className={styles.track} tabIndex={0} aria-label={`Run ${name}`}>
                <span className={styles.dot} style={vars({ "--demo-duration": `var(${name})` })} />
              </span>
            </li>
          ))}
          {easings.map((name) => (
            <li key={name} className={styles.motionRow}>
              <span className={styles.name}>{name}</span>
              <code>{motionTokens[name as keyof typeof motionTokens]}</code>
              <span className={styles.track} tabIndex={0} aria-label={`Run ${name}`}>
                <span className={styles.dot} style={vars({ "--demo-easing": `var(${name})` })} />
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
