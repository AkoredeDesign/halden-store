"use client";
/**
 * Collection header banner (DESIGN.md; MOTION.md "Built in Phase 2").
 *
 * A rounded panel in the collection's tint with a breadcrumb, the name in the
 * heading font, the description, the product count and the collection image.
 *
 * Motion:
 * - Structural: on load the heading reveals word by word (slow token, stagger),
 *   the page's "first section" reveal after the page-change wipe. The title is
 *   split into words only once the web fonts are ready (at most 600 ms), so no
 *   word box is laid out in the fallback face and moved by the font swap
 *   (fonts use display: swap; phones must keep layout shift at 0).
 * - Structural: the decorative image drifts slowly against the scroll as the
 *   banner leaves (scrubbed, 48 px desktop, 24 px phones by rule 8). It is
 *   scroll-linked, never auto-playing, so it needs no pause control.
 * - The image is never faded (it is the likely LCP on phones); it only moves.
 * - Reduced motion: nothing moves and nothing is hidden. No JavaScript: the
 *   words carry data-motion-reveal, which CSS hides only under html.js.
 */
import Image from "next/image";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { gsap } from "@/lib/gsap";
import type { ResolvedImage } from "@/lib/images";
import { motionLimits, motionMedia, motionScene, seconds } from "@/lib/motion";
import { REVEAL_DONE, REVEAL_TARGET } from "@/lib/motion-attributes";
import { prefersReducedMotion } from "@/lib/reveal";
import { useGsapContext } from "@/lib/use-gsap-context";
import type { ObjectPosition } from "@/types";
import styles from "./CollectionHeader.module.css";

interface CollectionHeaderProps {
  title: string;
  description: string;
  count: number;
  tintToken: string;
  image: ResolvedImage;
  /** CSS object-position of the cover-cropped image (collection data, imagePosition.banner). */
  imagePosition: ObjectPosition;
}

const { headingRiseYPercent, bannerDriftDesktopPx, bannerDriftPhonePx } = motionScene.collection;

export function CollectionHeader({ title, description, count, tintToken, image, imagePosition }: CollectionHeaderProps) {
  const ref = useRef<HTMLElement>(null);
  const [split, setSplit] = useState(false);

  useEffect(() => {
    let live = true;
    const timer = window.setTimeout(() => live && setSplit(true), motionLimits.maxHiddenMs);
    document.fonts?.ready.then(() => live && setSplit(true));
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, []);

  useGsapContext<HTMLElement>(
    (_context, banner) => {
      if (!split) return;
      const words = Array.from(banner.querySelectorAll<HTMLElement>("[data-heading-word]"));
      const markDone = () => {
        for (const word of words) word.setAttribute(REVEAL_DONE, "");
      };
      if (prefersReducedMotion()) {
        markDone();
        return;
      }

      gsap.fromTo(
        words,
        { yPercent: headingRiseYPercent, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: seconds("--motion-duration-slow"),
          stagger: seconds("--motion-stagger"),
          onComplete: () => {
            markDone();
            gsap.set(words, { clearProps: "transform,opacity" });
          },
        },
      );

      const mm = gsap.matchMedia();
      mm.add({ phone: motionMedia.phone, reduce: motionMedia.reduced }, (media) => {
        const { phone, reduce } = media.conditions as { phone: boolean; reduce: boolean };
        if (reduce) return;
        gsap.to(banner.querySelector("[data-banner-drift]"), {
          y: phone ? bannerDriftPhonePx : bannerDriftDesktopPx,
          ease: "none",
          scrollTrigger: { trigger: banner, start: "top top", end: "bottom top", scrub: true },
        });
      });
      return () => mm.revert();
    },
    [split],
    ref,
  );

  const words = title.split(" ");
  const driftStyle = {
    "--banner-tint": `var(${tintToken})`,
    "--banner-drift": `${bannerDriftDesktopPx}px`,
    "--image-position": imagePosition,
  } as CSSProperties;

  return (
    <section ref={ref} className={styles.banner} style={driftStyle} aria-labelledby="collection-title">
      <div className={styles.text}>
        <nav aria-label="Breadcrumb">
          <ol className={styles.crumbs}>
            <li>
              <Link href="/" className={styles.crumbLink}>
                Home
              </Link>
            </li>
            <li>
              <span aria-current="page" className={styles.crumbCurrent}>
                {title}
              </span>
            </li>
          </ol>
        </nav>
        <h1 id="collection-title" className={styles.title}>
          <span className="visually-hidden">{title}</span>
          <span aria-hidden="true" {...(split ? {} : { [REVEAL_TARGET]: "", "data-heading-word": "" })}>
            {split
              ? words.map((word, index) => (
              <Fragment key={index}>
                <span className={styles.wordMask}>
                  <span className={styles.word} data-heading-word="" {...{ [REVEAL_TARGET]: "" }} data-motion-layer="">
                    {word}
                  </span>
                </span>
                {index < words.length - 1 ? " " : null}
              </Fragment>
                ))
              : title}
          </span>
        </h1>
        <p className={styles.description}>{description}</p>
        <p className={styles.count}>
          {count} {count === 1 ? "shoe" : "shoes"}
        </p>
      </div>
      <div className={styles.frame}>
        <div className={styles.drift} data-banner-drift="" data-motion-layer="">
          <Image
            className={styles.image}
            src={image.src}
            alt=""
            width={image.width}
            height={image.height}
            sizes="(min-width: 1280px) 500px, (min-width: 768px) 50vw, calc(100vw - 40px)"
            preload
            loading="eager"
            fetchPriority="high"
          />
        </div>
      </div>
    </section>
  );
}
