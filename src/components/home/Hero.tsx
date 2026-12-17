"use client";
/**
 * Home hero: the signature moment (MOTION.md, "Hero, load" and "Hero, scroll").
 *
 * Load (hero tokens): the veil lifts off the panel and its backdrop scales
 * 1.08 to 1; the shoe slides in and settles at its angle (transform only, it is
 * never faded, so LCP is not delayed); the HALDEN letters rise; the headline
 * reveals word by word; the sentence and buttons fade up; the scroll cue bobs
 * until the first scroll. (The eyebrow and the three glass chips were removed
 * in Phase 7b: their messages live in the promise strip.)
 * Scroll: the shoe drifts and tilts, the giant word lags (parallax, 24 px cap on
 * phones), the panel scales down a little as it leaves.
 * Desktop with a fine pointer: the shoe tilts a little toward the pointer.
 * Reduced motion: none of it; everything is visible at once (the pre-hide CSS
 * only applies under prefers-reduced-motion: no-preference).
 * Ambient: an 8 s drift of the shoe's shadow (CSS), stopped by reduced motion
 * and by the shared pause.
 *
 * Every element GSAP moves is its own wrapper (data-motion-layer), so load,
 * scroll and pointer tweens never fight over one transform.
 *
 * Layout shift (fonts use display: swap): the headline is split into words
 * only once the web fonts are ready (at most motionLimits.maxHiddenMs), as on
 * the collection header, so no word box is laid out in the fallback face and
 * moved by the swap. Until then the whole headline is one hidden run of text
 * whose line height equals a word mask's, so splitting changes no height.
 */
import Image from "next/image";
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { PillLink } from "@/components/ui/PillLink";
import { easeInOut, gsap, ScrollTrigger } from "@/lib/gsap";
import type { ResolvedImage } from "@/lib/images";
import { motionLimits, motionMedia, motionScene, px, seconds } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reveal";
import { useGsapContext } from "@/lib/use-gsap-context";
import styles from "./Hero.module.css";

const HEADLINE = "Soft suede, made to wear in.";

/**
 * The CSS pre-hide state (before script runs) must equal the GSAP "from"
 * values, so it is passed to CSS from motionScene: one source for both.
 */
const preHide = {
  "--hero-backdrop-from": motionScene.hero.backdropScaleFrom,
  "--hero-rise": `${motionScene.hero.riseYPercent}%`,
  "--hero-shoe-x": `${motionScene.hero.shoeEnterXPercent}%`,
  "--hero-shoe-rotate": `${motionScene.hero.shoeEnterRotateDeg}deg`,
  "--hero-fade-y": `${px("--motion-distance-rise") / 2}px`,
} as CSSProperties;
const WORDMARK = "HALDEN";

interface HeroProps {
  image: ResolvedImage;
  imageAlt: string;
}

export function Hero({ image, imageAlt }: HeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  /** performance.now() when the load sequence started (null: not started). */
  const loadStart = useRef<number | null>(null);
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
      const heroMax = seconds("--motion-duration-hero-max");
      const slow = seconds("--motion-duration-slow");
      const step = seconds("--motion-stagger");
      const { hero } = motionScene;
      const loadTargets = q("[data-hero-load]");

      loadStart.current = performance.now();
      const load = gsap.timeline({
        onComplete: () => {
          ready();
          gsap.set(loadTargets, { clearProps: "transform,opacity" });
        },
      });
      load
        .fromTo(q("[data-hero-veil]"), { yPercent: 0 }, { yPercent: -100, duration: heroMin, ease: easeInOut }, 0)
        .fromTo(q("[data-hero-backdrop]"), { scale: hero.backdropScaleFrom }, { scale: 1, duration: heroMax }, 0)
        .fromTo(
          q("[data-hero-shoe]"),
          { x: 0, xPercent: hero.shoeEnterXPercent, rotation: hero.shoeEnterRotateDeg },
          { xPercent: 0, rotation: 0, duration: heroMax },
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
          .to(q("[data-hero-panel]"), { scale: hero.panelScaleLeave }, 0)
          .to(q("[data-hero-drift]"), { yPercent: hero.shoeScrollYPercent, rotation: hero.shoeScrollRotateDeg }, 0)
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

  // The giant HALDEN letters rise once the web fonts are ready (as the
  // headline words): the swap changes their widths, which moved them sideways
  // mid-rise with Plus Jakarta Sans (a layout shift on phones). Until then they
  // wait fully clipped below their line (CSS pre-hide, data-letters-ready).
  useGsapContext<HTMLElement>(
    (_context, section) => {
      if (!split || prefersReducedMotion()) return;
      const letters = section.querySelectorAll("[data-hero-letter]");
      const step = seconds("--motion-stagger");
      const elapsed = loadStart.current === null ? 0 : (performance.now() - loadStart.current) / 1000;
      gsap.fromTo(
        letters,
        { y: 0, yPercent: motionScene.hero.riseYPercent },
        {
          yPercent: 0,
          duration: seconds("--motion-duration-hero-min"),
          stagger: seconds("--motion-stagger-min"),
          delay: Math.max(0, step * 3 - elapsed),
          onStart: () => section.setAttribute("data-letters-ready", ""),
          onComplete: () => gsap.set(letters, { clearProps: "transform" }),
        },
      );
    },
    [split],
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

  const words = HEADLINE.split(" ");

  return (
    <section
      ref={sectionRef}
      className={styles.hero}
      style={preHide}
      data-hero=""
      data-motion-hero=""
      aria-labelledby="hero-title"
    >
      <div className={styles.panel} data-hero-panel="" data-motion-layer="">
        <div className={styles.backdrop} data-hero-backdrop="" data-hero-load="" data-motion-layer="" />

        <div className={styles.wordmark} data-hero-wordmark="" data-motion-layer="" aria-hidden="true">
          {WORDMARK.split("").map((letter, index) => (
            <span key={index} className={styles.letter} data-hero-letter="" data-motion-layer="">
              {letter}
            </span>
          ))}
        </div>

        <div className={styles.copy}>
          <h1 ref={titleRef} id="hero-title" className={styles.title} data-split={split ? "" : undefined}>
            <span className="visually-hidden">{HEADLINE}</span>
            {split ? (
              <span aria-hidden="true">
                {words.map((word, index) => (
                  <Fragment key={index}>
                    <span className={styles.wordMask}>
                      <span className={styles.word} data-hero-word="" data-motion-layer="">
                        {word}
                      </span>
                    </span>
                    {index < words.length - 1 ? " " : null}
                  </Fragment>
                ))}
              </span>
            ) : (
              <span aria-hidden="true" className={styles.whole}>
                {HEADLINE}
              </span>
            )}
          </h1>
          <p className={styles.lede} data-hero-fade="" data-hero-load="" data-motion-layer="">
            Low-top court sneakers on a gum rubber sole.
          </p>
        </div>

        <div className={styles.stage}>
          <div className={styles.shadow} data-motion-ambient="" aria-hidden="true" />
          <div className={styles.layer} data-hero-tilt="" data-motion-layer="">
            <div className={styles.layer} data-hero-drift="" data-motion-layer="">
              <div className={styles.layer} data-hero-shoe="" data-hero-load="" data-motion-layer="">
                <Image
                  className={styles.shoe}
                  src={image.src}
                  alt={imageAlt}
                  width={image.width}
                  height={image.height}
                  sizes="(min-width: 1024px) 50vw, 90vw"
                  preload
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
            </div>
          </div>
        </div>

        <div className={styles.actions} data-hero-fade="" data-hero-load="" data-motion-layer="">
          <PillLink href="/collections/court">Shop Court</PillLink>
          <PillLink href="/size-guide" variant="outline">
            Size guide
          </PillLink>
        </div>

        <div className={styles.cue} aria-hidden="true">
          <span className={styles.cueLine} data-motion-ambient="" />
          Scroll
        </div>

        <div className={styles.veil} data-hero-veil="" aria-hidden="true" />
      </div>
    </section>
  );
}
