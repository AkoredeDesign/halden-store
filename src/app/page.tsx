import styles from "./page.module.css";

/** Public holding page until Phase 1. */
export default function Home() {
  return (
    <div className={styles.holding}>
      <h1 className={styles.wordmark}>Halden</h1>
      <p className={styles.line}>Concept store by Ecom Elevate. Opening soon.</p>
    </div>
  );
}
