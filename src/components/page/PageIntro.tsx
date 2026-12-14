/**
 * The top of every content page (Phase 6a): breadcrumb (Home / page), an
 * optional eyebrow, the h1 with the word reveal, and a lede. Same breadcrumb
 * pattern as the collection and product pages (fixed-width separator, 44 px
 * crumbs), so nothing moves when the web font swaps in.
 */
import type { ReactNode } from "react";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { WordReveal } from "./WordReveal";
import styles from "./Page.module.css";

interface PageIntroProps {
  /** The h1. Also the current breadcrumb unless `crumb` is given. */
  title: string;
  crumb?: string;
  eyebrow?: string;
  children?: ReactNode;
}

export function PageIntro({ title, crumb, eyebrow, children }: PageIntroProps) {
  return (
    <header className={styles.intro}>
      <nav aria-label="Breadcrumb">
        <ol className={styles.crumbs}>
          <li>
            <Link href="/" className={styles.crumbLink}>
              Home
            </Link>
          </li>
          <li>
            <span aria-current="page" className={styles.crumbCurrent}>
              {crumb ?? title}
            </span>
          </li>
        </ol>
      </nav>
      {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
      <h1 className={styles.title}>
        <WordReveal text={title} />
      </h1>
      {children ? <div className={styles.lede}>{children}</div> : null}
    </header>
  );
}
