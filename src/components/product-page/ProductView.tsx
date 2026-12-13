"use client";
/**
 * Product page (MOTION.md "Built in Phase 3").
 *
 * Layout: phones stack gallery, buy panel (breadcrumb, collection pill, name,
 * price, material, colour, size, add to bag) and details. From 1024 px two
 * columns: gallery and details on the left, the buy panel sticky on the right.
 *
 * Load motion (structural layer, CSS only, no GSAP): the gallery slides in and
 * the title, price and material rise with the stagger token, slow token,
 * ease-out. Only under html.js and no reduced-motion preference, so without
 * JavaScript or with reduced motion everything is in place from the start.
 * The gallery image is never faded (it is the LCP); it only moves.
 */
import Image from "next/image";
import type { CSSProperties } from "react";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import type { ProductView as View } from "@/lib/product-view";
import styles from "./ProductView.module.css";

interface ProductViewProps {
  view: View;
}

const rise = (index: number) => ({ "--rise-index": index }) as CSSProperties;

export function ProductView({ view }: ProductViewProps) {
  const collectionHref = `/collections/${view.collection.handle}`;
  const first = view.colours[0].images[0];

  return (
    <div className={styles.page}>
      <div className={`container ${styles.layout}`}>
        <div className={styles.gallery}>
          <Image
            className={styles.stillImage}
            src={first.src}
            alt={first.alt}
            width={first.width}
            height={first.height}
            sizes="(min-width: 1024px) 50vw, 100vw"
            preload
            loading="eager"
            fetchPriority="high"
          />
        </div>

        <div className={styles.buy}>
          <div className={styles.buyInner}>
            <nav aria-label="Breadcrumb">
              <ol className={styles.crumbs}>
                <li>
                  <Link href="/" className={`${styles.crumbLink} ${styles.crumbHome}`}>
                    Home
                  </Link>
                </li>
                <li>
                  <Link href={collectionHref} className={`${styles.crumbLink} ${styles.crumbCollection}`}>
                    {view.collection.title}
                  </Link>
                </li>
                <li>
                  <span aria-current="page" className={styles.crumbCurrent}>
                    {view.title}
                  </span>
                </li>
              </ol>
            </nav>

            <Link href={collectionHref} className={styles.collectionPill}>
              {view.collection.title} collection
            </Link>

            <h1 className={`${styles.title} ${styles.rise}`} style={rise(0)}>
              {view.title}
            </h1>
            <p className={`${styles.price} ${styles.rise}`} style={rise(1)}>
              {view.price}
            </p>
            <p className={`${styles.material} ${styles.rise}`} style={rise(2)}>
              {view.tagline}
            </p>
          </div>
        </div>

        <div className={styles.info} />
      </div>
    </div>
  );
}
