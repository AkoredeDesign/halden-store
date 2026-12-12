/**
 * Temporary page for routes built in later phases (listed in BUILD-PLAN.md,
 * "Temporary routes to replace"). Returns 200 so no link on the site 404s,
 * and carries the site-wide noindex.
 */
import type { Metadata } from "next";
import { PillLink } from "@/components/ui/PillLink";
import styles from "./ComingSoon.module.css";

interface ComingSoonProps {
  /** What the page will be, e.g. "The Court collection". */
  name: string;
  /** One calm line about what will be here. */
  detail: string;
}

export function ComingSoon({ name, detail }: ComingSoonProps) {
  return (
    <section className={styles.wrap} aria-labelledby="coming-soon-title">
      <p className={styles.eyebrow}>{name}</p>
      <h1 id="coming-soon-title" className={styles.title}>
        This page is being built
      </h1>
      <p className={styles.text}>{detail}</p>
      <PillLink href="/">Back to the home page</PillLink>
    </section>
  );
}

/** Metadata for a temporary page: a real title and description, and noindex (also set site-wide). */
export function comingSoonMetadata(title: string, description: string): Metadata {
  return {
    title: `${title} · Halden`,
    description,
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}
