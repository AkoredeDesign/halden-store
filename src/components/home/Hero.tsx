"use client";
/**
 * Home hero: the signature moment (MOTION.md, "Hero, load" and "Hero, scroll").
 *
 * Layout (Phase 7b step 5): a rounded Sand to Oatmeal panel (the header sits
 * over its top). In it, a giant solid HALDEN wordmark (decorative,
 * aria-hidden) spans 92% of the panel's content width; the
 * floating Ashby cut-out sits in front of it, over its lower 40%. Desktop:
 * the headline and the two buttons bottom left, "Three collections" with
 * Court, Loafer and Cork bottom right. Phones: the same order, stacked (the
 * "Three collections" label visually hidden there).
 *
 * Load (hero tokens): the HALDEN letters rise one by one from below their clip
 * line once the wordmark font (Cormorant Garamond 500, Phase 7b step 6) is
 * ready (at most motionLimits.maxHiddenMs); the shoe
 * settles from a slightly larger scale and a bigger tilt (transform only, it is
 * never faded, so LCP is not delayed); the headline rises word by word; the
 * buttons and the collection links fade up; the scroll cue bobs until the
 * first scroll (at most 4 bobs, under 5 s).
 * Scroll: the shoe rises and tilts while the wordmark lags (two speeds; both
 * capped at 24 px on phones).
 * Desktop with a fine pointer: the shoe tilts a little toward the pointer.
 * Nothing loops: the idle float and shadow drift were removed in Phase 7b
 * step 5. Once the load has played, the shoe moves only with scroll or pointer.
 * Reduced motion: none of it; everything is visible at once (the pre-hide CSS
 * only applies under prefers-reduced-motion: no-preference).
 *
 * Every element that moves is its own wrapper (data-motion-layer), so load,
 * scroll and pointer transforms never fight over one element.
 *
 * Layout shift (fonts use display: swap): the wordmark's size comes from the
 * viewport width alone (CSS), and its letters stay hidden until their rise
 * starts after the font is ready. The headline is split into words only once
 * the fonts are ready; until then it is one hidden run of text whose line
 * height equals a word mask's, so splitting changes no height.
 *
 * Streaming (Phase 7b step 6): on a slow network Chrome could paint a half-
 * parsed hero (wordmark and shoe, no headline yet); the panel centres its
 * content, so it re-centred when the rest arrived (layout shift 0.03 to 0.05
 * at 320 under Slow 4G). A render-blocking <link rel="expect"> (React hoists
 * it into <head>) holds the first paint until the hero's last element
 * (#hero-end) is parsed. Browsers without it ignore it.
 */
import Image from "next/image";
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { PillLink } from "@/components/ui/PillLink";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { HERO_SOURCE, heroImageLoader } from "@/lib/hero-image";
import type { ResolvedImage } from "@/lib/images";
import { motionLimits, motionMedia, motionScene, px, seconds } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reveal";
import { useGsapContext } from "@/lib/use-gsap-context";
import styles from "./Hero.module.css";

/** The headline, set on two lines ("Soft suede," / "made to wear in."). */
const HEADLINE_LINES = [
  ["Soft", "suede,"],
  ["made", "to", "wear", "in."],
] as const;
const HEADLINE = HEADLINE_LINES.map((line) => line.join(" ")).join(" ");
const WORDMARK = "HALDEN";

/**
 * The CSS pre-hide state (before script runs) must equal the GSAP "from"
 * values, so it is passed to CSS from motionScene: one source for both.
 */
const preHide = {
  "--hero-rise": `${motionScene.hero.riseYPercent}%`,
  "--hero-shoe-from-scale": motionScene.hero.shoeSettleScaleFrom,
  "--hero-shoe-from-rotate": `${motionScene.hero.shoeSettleRotateDeg}deg`,
  "--hero-fade-y": `${px("--motion-distance-rise") / 2}px`,
} as CSSProperties;

export interface HeroCollectionLink {
  href: string;
  label: string;
}

interface HeroProps {
  image: ResolvedImage;
  imageAlt: string;
  collections: readonly HeroCollectionLink[];
}

export function Hero({ image, imageAlt, collections }: HeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  /** performance.now() when the load sequence started (null: not started). */
  const loadStart = useRef<number | null>(null);
  const [split, setSplit] = useState(false);
  const [lettersReady, setLettersReady] = useState(false);

  // Fonts ready, or the failsafe: nothing waits longer than maxHiddenMs.
  useEffect(() => {
    let live = true;
    const timer = window.setTimeout(() => live && setSplit(true), motionLimits.maxHiddenMs);
    document.fonts?.ready.then(() => live && setSplit(true));
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, []);

  // The wordmark font alone (not every font on the page), or the same
  // failsafe: the letters' widths come from this face.
  useEffect(() => {
    let live = true;
    const go = () => live && setLettersReady(true);
    const timer = window.setTimeout(go, motionLimits.maxHiddenMs);
    const word = sectionRef.current?.querySelector("[data-hero-wordmark]");
    if (word && document.fonts) {
      const style = getComputedStyle(word);
      document.fonts.load(`${style.fontWeight} 1em ${style.fontFamily}`, WORDMARK).then(go, go);
    } else go();
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, []);

  useGsapContext<HTMLElement>(
    (_context, section) => {
      const q = gsap.utils.selector(section);
      const ready = () => section.setAttribute("data-hero-ready", "");

      // Stop the cue on the first scroll (CSS fades it out).
      const onFirstScroll = () => section.setAttribute("data-scrolled", "");
      if (window.scrollY > 0) onFirstScroll();
      else window.addEventListener("scroll", onFirstScroll, { once: true, passive: true });

      if (prefersReducedMotion()) {
        ready();
        section.setAttribute("data-letters-ready", "");
        return () => window.removeEventListener("scroll", onFirstScroll);
      }

      // ---- Load sequence (signature) ----------------------------------
      const heroMin = seconds("--motion-duration-hero-min");
      const slow = seconds("--motion-duration-slow");
      const step = seconds("--motion-stagger");
      const { hero } = motionScene;
      const loadTargets = q("[data-hero-load]");

      loadStart.current = performance.now();
      gsap
        .timeline({
          onComplete: () => {
            ready();
            gsap.set(loadTargets, { clearProps: "transform,opacity" });
          },
        })
        .fromTo(
          q("[data-hero-shoe]"),
          { scale: hero.shoeSettleScaleFrom, rotation: hero.shoeSettleRotateDeg },
          { scale: 1, rotation: 0, duration: heroMin },
          step * 2,
        )
        .fromTo(
          q("[data-hero-fade]"),
          { opacity: 0, y: px("--motion-distance-rise") / 2 },
          { opacity: 1, y: 0, duration: slow, stagger: step },
          step * 6,
        );

      // ---- Scroll scene and pointer tilt -------------------------------
      const mm = gsap.matchMedia();
      mm.add({ phone: motionMedia.phone, desktopPointer: motionMedia.desktopPointer }, (media) => {
        const { phone, desktopPointer } = media.conditions as { phone: boolean; desktopPointer: boolean };

        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: section, start: "top top", end: "bottom top", scrub: true },
          })
          .to(
            q("[data-hero-drift]"),
            { y: phone ? hero.shoeScrollPhonePx : hero.shoeScrollDesktopPx, rotation: hero.shoeScrollRotateDeg },
            0,
          )
          .to(q("[data-hero-wordmark]"), { y: phone ? hero.wordParallaxPhonePx : hero.wordParallaxDesktopPx }, 0);

        if (!desktopPointer) return;
        const tilt = q("[data-hero-tilt]")[0];
        const duration = seconds("--motion-duration-base");
        const rotate = gsap.quickTo(tilt, "rotation", { duration });
        const moveX = gsap.quickTo(tilt, "x", { duration });
        const moveY = gsap.quickTo(tilt, "y", { duration });
        const onMove = (event: PointerEvent) => {
          const box = section.getBoundingClientRect();
          const nx = ((event.clientX - box.left) / box.width) * 2 - 1;
          const ny = ((event.clientY - box.top) / box.height) * 2 - 1;
          rotate(nx * hero.pointerTiltDeg);
          moveX(nx * hero.pointerShiftPx);
          moveY(ny * hero.pointerShiftPx);
        };
        const onLeave = () => {
          rotate(0);
          moveX(0);
          moveY(0);
        };
        section.addEventListener("pointermove", onMove);
        section.addEventListener("pointerleave", onLeave);
        return () => {
          section.removeEventListener("pointermove", onMove);
          section.removeEventListener("pointerleave", onLeave);
        };
      });

      // Fonts can change line heights after load; re-measure triggers once.
      document.fonts?.ready.then(() => ScrollTrigger.refresh());

      return () => {
        window.removeEventListener("scroll", onFirstScroll);
        mm.revert();
      };
    },
    [],
    sectionRef,
  );

  // The HALDEN letters rise one by one once the wordmark font is ready (or
  // the failsafe fired): the swap changes their widths, which would move them
  // sideways mid-rise. Until then they wait hidden below their clip line (CSS
  // pre-hide, data-letters-ready).
  useGsapContext<HTMLElement>(
    (_context, section) => {
      if (!lettersReady || prefersReducedMotion()) return;
      const letters = section.querySelectorAll("[data-hero-letter]");
      const step = seconds("--motion-stagger");
      const elapsed = loadStart.current === null ? 0 : (performance.now() - loadStart.current) / 1000;
      gsap.fromTo(
        letters,
        { y: 0, yPercent: motionScene.hero.riseYPercent },
        {
          yPercent: 0,
          duration: seconds("--motion-duration-hero-min"),
          stagger: step,
          delay: Math.max(0, step - elapsed),
          onStart: () => section.setAttribute("data-letters-ready", ""),
          onComplete: () => gsap.set(letters, { clearProps: "transform" }),
        },
      );
    },
    [lettersReady],
    sectionRef,
  );

  // Headline words, once split (after the fonts). They keep their place in the
  // load sequence (stagger x 4 after it starts), or start at once if the fonts
  // took longer than that.
  useGsapContext<HTMLHeadingElement>(
    (_context, title) => {
      if (!split || prefersReducedMotion()) return;
      const words = title.querySelectorAll("[data-hero-word]");
      const step = seconds("--motion-stagger");
      const elapsed = loadStart.current === null ? 0 : (performance.now() - loadStart.current) / 1000;
      gsap.fromTo(
        words,
        { y: 0, yPercent: motionScene.hero.riseYPercent, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: seconds("--motion-duration-slow"),
          stagger: step,
          delay: Math.max(0, step * 4 - elapsed),
          onComplete: () => {
            title.setAttribute("data-words-done", "");
            gsap.set(words, { clearProps: "transform,opacity" });
          },
        },
      );
    },
    [split],
    titleRef,
  );

  return (
    <section
      ref={sectionRef}
      className={styles.hero}
      style={preHide}
      data-hero=""
      data-motion-hero=""
      aria-labelledby="hero-title"
    >
      <link rel="expect" href="#hero-end" blocking="render" />
      <div className={styles.panel} data-hero-panel="">
        <div className={styles.wordmarkRow}>
          <div className={styles.wordmark} data-hero-wordmark="" data-motion-layer="" aria-hidden="true">
            {WORDMARK.split("").map((letter, index) => (
              <span key={index} className={styles.letter} data-hero-letter="" data-motion-layer="">
                {letter}
              </span>
            ))}
          </div>
        </div>

        <div className={styles.stage}>
          <div className={styles.shadow} data-hero-shadow="" aria-hidden="true" />
          <div className={styles.layer} data-hero-tilt="" data-motion-layer="">
            <div className={styles.layer} data-hero-drift="" data-motion-layer="">
              <div className={styles.layer} data-hero-shoe="" data-hero-load="" data-motion-layer="">
                <Image
                  className={styles.shoe}
                  // Fixed WebP sizes instead of the optimiser: src/lib/hero-image.ts.
                  loader={image.src === HERO_SOURCE ? heroImageLoader : undefined}
                  src={image.src}
                  alt={imageAlt}
                  width={image.width}
                  height={image.height}
                  // The image is the 2000 x 2500 canvas, 1.25 x the stage width
                  // (the shoe fills 80% of it): stage 45% of the content on
                  // desktop (at most 1240 px), 70% on tablets, 100% on phones,
                  // and below 1024 px never taller than 34svh (57.6vh of width).
                  sizes="(min-width: 1280px) 700px, (min-width: 1024px) 50vw, (min-width: 768px) min(87.5vw - 49px, 57.6vh), min(125vw - 70px, 57.6vh)"
                  preload
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
            </div>
          </div>
        </div>

        <div className={styles.copy}>
          <h1 ref={titleRef} id="hero-title" className={styles.title} data-split={split ? "" : undefined}>
            <span className="visually-hidden">{HEADLINE}</span>
            {split ? (
              <span aria-hidden="true">
                {HEADLINE_LINES.map((line, lineIndex) => (
                  <span key={lineIndex} className={styles.line} data-hero-line="">
                    {line.map((word, index) => (
                      <Fragment key={index}>
                        <span className={styles.wordMask}>
                          <span className={styles.word} data-hero-word="" data-motion-layer="">
                            {word}
                          </span>
                        </span>
                        {index < line.length - 1 ? " " : null}
                      </Fragment>
                    ))}
                  </span>
                ))}
              </span>
            ) : (
              <span aria-hidden="true" className={styles.whole}>
                {HEADLINE_LINES.map((line, lineIndex) => (
                  <span key={lineIndex} className={styles.line}>
                    {line.join(" ")}
                  </span>
                ))}
              </span>
            )}
          </h1>
          <div className={styles.actions} data-hero-fade="" data-hero-load="" data-motion-layer="">
            <PillLink href="/collections/court">Shop Court</PillLink>
            <PillLink href="/size-guide" variant="outline">
              Size guide
            </PillLink>
          </div>
        </div>

        <div className={styles.collections} data-hero-fade="" data-hero-load="" data-motion-layer="" data-hero-collections="">
          <p id="hero-collections-label" className={styles.collectionsLabel}>
            Three collections
          </p>
          <ul className={styles.collectionsList} aria-labelledby="hero-collections-label">
            {collections.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={styles.collectionLink}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div id="hero-end" className={styles.cue} aria-hidden="true">
          <span className={styles.cueLine} />
          Scroll
        </div>
      </div>
    </section>
  );
}
