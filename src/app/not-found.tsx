/**
 * The branded 404 (Phase 6a), for unknown routes and for unknown product and
 * collection handles (src/proxy.ts rewrites those with a real 404 status).
 * A calm message, links to the collections and home, and one small original
 * drawing: an odd pair, one shoe standing and one tipped over.
 *
 * Motion (structural, once on load): the standing shoe slides in, the second
 * drops and tips into place. CSS keyframes, transform and opacity only, under
 * html.js and no reduced-motion preference. Without JavaScript or with
 * reduced motion the drawing is simply there. No search yet (Phase 6b).
 */
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { PillLink } from "@/components/ui/PillLink";
import { collections } from "@/data/collections";
import { pageMetadata } from "@/lib/metadata";
import { motionScene } from "@/lib/motion";
import styles from "./not-found.module.css";

export const metadata: Metadata = pageMetadata({
  title: "Page not found",
  description: "This page does not exist at the Halden concept store. The collections are one step away.",
});

/** A low court shoe in side profile, toe to the left. Drawn for Halden, original. */
function Shoe({ className }: { className: string }) {
  return (
    <g className={className}>
      <path
        className={styles.upper}
        d="M10 64 C10 52 18 46 34 44 C56 41 70 36 84 28 L112 22 C128 20 146 20 160 22 C172 24 180 30 182 42 L184 64 Z"
      />
      <rect className={styles.sole} x="6" y="64" width="182" height="14" rx="7" />
      <path className={styles.line} d="M88 30 L96 44 M100 26 L108 41 M112 23 L119 38" />
      <path className={styles.line} d="M168 25 C176 30 178 38 178 46" />
    </g>
  );
}

const tip = motionScene.content.notFoundTipDeg;

export default function NotFound() {
  return (
    <div className={`container ${styles.wrap}`}>
      <svg className={styles.art} viewBox="0 0 420 150" aria-hidden="true"
        focusable="false"
        data-not-found-art=""
        style={{ "--tip": `${tip}deg` } as CSSProperties}
      >
        <line className={styles.floor} x1="4" y1="132" x2="416" y2="132" />
        <g transform="translate(16 54)">
          <Shoe className={styles.first} />
        </g>
        <g transform={`translate(226 34) rotate(${tip} 96 70)`}>
          <Shoe className={styles.second} />
        </g>
      </svg>
      <p className={styles.code}>404</p>
      <h1 className={styles.title}>Page not found</h1>
      <p className={styles.text}>This page does not exist, or it has moved. The shoes are where they always were.</p>
      <div className={styles.actions}>
        <PillLink href="/collections/all">Shop all shoes</PillLink>
        <PillLink href="/" variant="outline">
          Home
        </PillLink>
      </div>
      <nav aria-label="Collections" className={styles.collections}>
        <ul>
          {collections.map((collection) => (
            <li key={collection.handle}>
              <Link href={`/collections/${collection.handle}`} className={styles.collectionLink}>
                {collection.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
