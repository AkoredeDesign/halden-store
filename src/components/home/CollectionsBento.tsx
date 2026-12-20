"use client";
/**
 * Collections bento (structural layer). Three tinted tiles: Court large,
 * Loafer and Cork smaller; one column on phones.
 *
 * - Each tile slides in once from its own side (Court left, Loafer right,
 *   Cork left), about 12 percent of the viewport width plus a fade.
 * - The image inside drifts about 8 percent of its frame against the scroll.
 * - Hover (pointer devices only): lift, in CSS.
 * - The section clips horizontal overflow, so a slide-in never adds sideways
 *   scroll. Reduced motion: no slide, no drift; tiles are simply there.
 */
import Image from "next/image";
import { useRef, type CSSProperties } from "react";
import { PillLink } from "@/components/ui/PillLink";
import { gsap } from "@/lib/gsap";
import type { ResolvedImage } from "@/lib/images";
import { motionMedia, motionScene } from "@/lib/motion";
import { REVEAL_FROM, REVEAL_TARGET, Reveal, revealOnce, type RevealFrom } from "@/lib/motion-reveal";
import { useGsapContext } from "@/lib/use-gsap-context";
import type { CollectionHandle, ObjectPosition } from "@/types";
import styles from "./CollectionsBento.module.css";

export interface BentoTile {
  handle: CollectionHandle;
  title: string;
  description: string;
  priceFrom: string;
  tintToken: string;
  image: ResolvedImage;
  imageAlt: string;
  /** CSS object-position of the cover-cropped image (collection data, imagePosition.tile). */
  imagePosition: ObjectPosition;
}

const FROM: Record<CollectionHandle, RevealFrom> = { court: "left", loafer: "right", cork: "left" };

/** The image wrapper is taller than its frame by the drift, so the drift never shows an edge. */
const drift = motionScene.tile.imageDriftPercent;
const driftStyle = { "--tile-drift-inset": `${-drift / 2}%` } as CSSProperties;
/** Half the drift, in percent of the (taller) wrapper's own height: 4 / 1.08 = 3.7 for an 8 percent drift. */
const driftYPercent = drift / 2 / (1 + drift / 100);

export function CollectionsBento({ tiles }: { tiles: readonly BentoTile[] }) {
  const gridRef = useRef<HTMLDivElement>(null);

  useGsapContext<HTMLDivElement>(
    (_context, grid) => {
      for (const tile of grid.querySelectorAll<HTMLElement>(`[${REVEAL_TARGET}]`)) {
        revealOnce(tile, [tile]);
      }
      const mm = gsap.matchMedia();
      mm.add(motionMedia.noPreference, () => {
        for (const frame of grid.querySelectorAll<HTMLElement>("[data-tile-frame]")) {
          gsap.fromTo(
            frame.querySelector("[data-tile-drift]"),
            { yPercent: -driftYPercent },
            {
              yPercent: driftYPercent,
              ease: "none",
              scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true },
            },
          );
        }
      });
      return () => mm.revert();
    },
    [],
    gridRef,
  );

  return (
    <section className={styles.section} aria-labelledby="collections-title">
      <div className="container">
        <Reveal className={styles.head} start="top bottom">
          <h2 id="collections-title" className={styles.title}>
            Three collections
          </h2>
          <p className={styles.intro}>Court shoes, loafers and cork sandals, all in suede.</p>
        </Reveal>

        <div ref={gridRef} className={styles.grid}>
          {tiles.map((tile) => (
            <article
              key={tile.handle}
              className={styles.tile}
              data-tile={tile.handle}
              style={{ "--tile-tint": `var(${tile.tintToken})`, "--image-position": tile.imagePosition, ...driftStyle } as CSSProperties}
              {...{ [REVEAL_TARGET]: "", [REVEAL_FROM]: FROM[tile.handle] }}
              aria-labelledby={`tile-${tile.handle}`}
            >
              <div className={styles.frame} data-tile-frame="">
                <div className={styles.drift} data-tile-drift="" data-motion-layer="">
                  <Image
                    className={styles.image}
                    src={tile.image.src}
                    alt={tile.imageAlt}
                    width={tile.image.width}
                    height={tile.image.height}
                    // Square photos under object-fit: cover, so the Court tile's height (about 780 px) counts too.
                    sizes={
                      tile.handle === "court"
                        ? "(min-width: 1280px) 780px, (min-width: 768px) 75vw, calc(100vw - 40px)"
                        : "(min-width: 1280px) 490px, (min-width: 768px) 40vw, calc(100vw - 40px)"
                    }
                  />
                </div>
              </div>
              <div className={styles.body}>
                <h3 id={`tile-${tile.handle}`} className={styles.name}>
                  {tile.title}
                </h3>
                <p className={styles.copy}>{tile.description}</p>
                <div className={styles.foot}>
                  <p className={styles.price}>From {tile.priceFrom}</p>
                  <PillLink href={`/collections/${tile.handle}`} variant="outline">
                    Shop {tile.title}
                  </PillLink>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
