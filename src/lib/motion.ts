/**
 * Halden motion tokens: the one shared timing file (see MOTION.md).
 *
 * Every key is the exact name of a CSS custom property in src/styles/tokens.css,
 * with the same value. `npm run check:tokens` fails if the two drift apart, so
 * CSS and script always read the same numbers.
 *
 * Motion rules index (full text in MOTION.md, "Rules"):
 *  1. Every reveal plays once, the first time the element enters the screen.
 *  2. Price, size picker and buy button are never hidden for more than 600 ms.
 *  3. Animate transform and opacity only (never width, height, top, left).
 *  4. The hero image is never faded in from zero opacity; slide or scale only.
 *  5. Reserve space for everything that moves: layout shift stays at 0.
 *  6. Reduced motion: no parallax, no pinning, no flying image; reveals become
 *     a 150 ms fade (--motion-duration-reduced).
 *  7. No JavaScript: all content is visible; reveal state is added by script.
 *  8. Phones: no pointer tilt, parallax capped at 24 px, native scrolling,
 *     pinned section only on viewports taller than 600 px.
 *  9. Hold 60 fps on a mid-range Android phone, or simplify the scene.
 * Every animation belongs to exactly one layer: signature, structural,
 * feedback or ambient. No magic numbers in components: import from here.
 */

export const motionTokens = {
  "--motion-duration-fast": "180ms",
  "--motion-duration-base": "320ms",
  "--motion-duration-slow": "600ms",
  "--motion-duration-hero-min": "900ms",
  "--motion-duration-hero-max": "1200ms",
  "--motion-duration-wipe": "450ms",
  "--motion-duration-reduced": "150ms",
  "--motion-stagger-min": "60ms",
  "--motion-stagger": "70ms",
  "--motion-stagger-max": "80ms",
  "--motion-ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
  "--motion-ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)",
  "--motion-ease-linear": "linear",
  "--motion-distance-lift": "6px",
  "--motion-distance-rise": "24px",
  "--motion-distance-slide": "48px",
} as const;

export type MotionTokenName = keyof typeof motionTokens;

type DurationTokenName = Extract<MotionTokenName, `--motion-duration-${string}` | `--motion-stagger${string}`>;
type EasingTokenName = Extract<MotionTokenName, `--motion-ease-${string}`>;

/** Duration or stagger token as a number of milliseconds, for script-driven motion. */
export function ms(name: DurationTokenName): number {
  return Number.parseFloat(motionTokens[name]);
}

/**
 * Duration or stagger token in SECONDS, for GSAP. The one place ms become s:
 * GSAP code calls this and never divides by 1000 itself.
 */
export function seconds(name: DurationTokenName): number {
  return ms(name) / 1000;
}

/** A computed millisecond value (e.g. from motionLimits) in seconds, for GSAP. */
export function secondsFromMs(value: number): number {
  return value / 1000;
}

/** Distance token as a number of px (e.g. the 6 px card lift). */
export function px(name: Extract<MotionTokenName, `--motion-distance-${string}`>): number {
  return Number.parseFloat(motionTokens[name]);
}

/** Easing token as a CSS timing function string (for the Web Animations API). */
export function easing(name: EasingTokenName): string {
  return motionTokens[name];
}

/** Cubic-bezier control points, for tools that take numbers (e.g. a future GSAP CustomEase). */
export function bezierPoints(name: Exclude<EasingTokenName, "--motion-ease-linear">): [number, number, number, number] {
  const match = motionTokens[name].match(/cubic-bezier\(([^)]+)\)/);
  if (!match) throw new Error(`${name} is not a cubic-bezier`);
  const [x1, y1, x2, y2] = match[1].split(",").map((part) => Number.parseFloat(part));
  return [x1, y1, x2, y2];
}

/**
 * Easing token as a function of progress (0 to 1), for GSAP. A small
 * cubic-bezier solver, so GSAP runs exactly the CSS curves without the
 * CustomEase plugin.
 */
export function bezierEase(name: Exclude<EasingTokenName, "--motion-ease-linear">): (progress: number) => number {
  const [x1, y1, x2, y2] = bezierPoints(name);
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  const epsilon = 1e-6;

  return (progress: number) => {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;
    // Newton-Raphson first; bisection if the slope is too flat to trust.
    let t = progress;
    for (let i = 0; i < 8; i += 1) {
      const error = sampleX(t) - progress;
      if (Math.abs(error) < epsilon) return sampleY(t);
      const slope = slopeX(t);
      if (Math.abs(slope) < epsilon) break;
      t -= error / slope;
    }
    let low = 0;
    let high = 1;
    t = progress;
    for (let i = 0; i < 24; i += 1) {
      const x = sampleX(t);
      if (Math.abs(x - progress) < epsilon) break;
      if (x < progress) low = t;
      else high = t;
      t = (low + high) / 2;
    }
    return sampleY(t);
  };
}

/** Non-timing motion limits from the brief (rules 2 and 8). */
export const motionLimits = {
  /** Price, size picker and buy button are never hidden longer than this. */
  maxHiddenMs: 600,
  /** Parallax travel cap on phones, in px. */
  phoneParallaxMaxPx: 24,
  /** The pinned section runs only on viewports taller than this, in px. */
  pinMinViewportHeightPx: 600,
  /**
   * No-flash failsafe: if the motion script has not started this long after the
   * head script ran, the "js" class is removed so nothing stays hidden. The
   * same delay after window "load" removes "js-scene" (the pinned story's
   * class) only if the motion script never started (Phase 7b step 7).
   */
  revealFailsafeMs: 4000,
  /** Page-change wipe failsafe: the panel is removed this long after it started, whatever happened. */
  wipeFailsafeMs: 1500,
} as const;

/** Media queries that decide which motion runs where (rule 8). */
export const motionMedia = {
  reduced: "(prefers-reduced-motion: reduce)",
  noPreference: "(prefers-reduced-motion: no-preference)",
  /** Pointer tilt runs only on a desktop with a fine, hovering pointer. */
  desktopPointer: "(min-width: 1024px) and (hover: hover) and (pointer: fine)",
  phone: "(max-width: 767px)",
  /**
   * The materials story pins only here (rule 6 and rule 8: no reduced motion,
   * viewport taller than motionLimits.pinMinViewportHeightPx). The same query
   * is written in MaterialsStory.module.css; keep them in step.
   */
  storyPinned: "(prefers-reduced-motion: no-preference) and (min-height: 601px)",
} as const;

/**
 * Scene values for Phase 1, so components hold no magic numbers. Distances in
 * px, percentages as plain numbers, angles in degrees, scales as factors.
 */
export const motionScene = {
  hero: {
    /**
     * Load (Phase 7b step 4): the shoe settles from a little larger and this
     * much more tilted. Scale and rotate only, never from opacity 0 (LCP).
     */
    shoeSettleScaleFrom: 1.06,
    shoeSettleRotateDeg: 8,
    /**
     * Scroll: the shoe rises and tilts while the giant word lags behind, so
     * the two move at different speeds (parallax). Phones: both capped (rule 8).
     */
    shoeScrollDesktopPx: -64,
    shoeScrollPhonePx: -motionLimits.phoneParallaxMaxPx,
    shoeScrollRotateDeg: -4,
    wordParallaxDesktopPx: 96,
    wordParallaxPhonePx: motionLimits.phoneParallaxMaxPx,
    /** Letters and words rise from below their line (% of their own height). */
    riseYPercent: 110,
    /** Desktop only: the shoe tilts toward the pointer. */
    pointerTiltDeg: 5,
    pointerShiftPx: 14,
  },
  reveal: {
    /** Side slides travel this share of the viewport width (about 12 percent). */
    slideViewportShare: 0.12,
    /** Default trigger: when the element's top passes this point of the viewport. */
    start: "top 88%",
  },
  tile: {
    /** The image inside a collection tile drifts this % of the tile against the scroll. */
    imageDriftPercent: 8,
  },
  card: {
    /** Desktop pointer tilt of the card image, in degrees. */
    tiltDeg: 3,
  },
  row: {
    /** The centred card in the New arrivals row scales from this to 1. */
    cardScaleMin: 0.92,
  },
  /** Phase 2: collection pages. */
  collection: {
    /** Heading words rise from below their line (% of their own height), as on the hero. */
    headingRiseYPercent: 110,
    /** The banner image drifts this far against the scroll as the banner leaves (desktop). */
    bannerDriftDesktopPx: 48,
    /** Phones: capped by rule 8. */
    bannerDriftPhonePx: motionLimits.phoneParallaxMaxPx,
  },
  /** Phase 3: product page. */
  product: {
    /** Pointer devices: the gallery image zooms by this factor and follows the cursor. */
    zoomScale: 2,
    /** Touch: the full-screen lightbox shows the image at this factor, dragged to pan. */
    lightboxScale: 2,
    /** The add-to-bag button shows the check and "Added" for this long, in ms. */
    addedHoldMs: 1600,
  },
  /** Phase 4: fly-to-cart and the cart drawer. */
  cart: {
    /** The flying image lands at this share of the bag button's width. */
    landingShare: 0.5,
    /** The curve's control point: this share of the way across (x) and up (y), so it rises first, then glides over. */
    curveXShare: 0.3,
    curveYShare: 0.9,
    /** Points sampled along the curve (keyframes; the slow token's ease-out runs over all of them). */
    curveSamples: 12,
    /** Opacity starts to drop after this share of the flight, down to endOpacity. */
    fadeFrom: 0.7,
    endOpacity: 0.35,
    /** When the gallery image is off screen (sticky bar), a square this size flies from the pressed button, in px. */
    fallbackSizePx: 96,
    /** Drawer lines stagger in; lines past this index start together. */
    maxStaggerSteps: 6,
  },
  /** Phase 6a: content pages (about, size guide, utility pages, 404). */
  content: {
    /** Page headings: words rise from below their line (% of their own height), as on the collection header. */
    headingRiseYPercent: 110,
    /** Images drift this far against the scroll inside their frame (desktop). */
    imageDriftDesktopPx: 40,
    /** Phones: capped by rule 8. */
    imageDriftPhonePx: motionLimits.phoneParallaxMaxPx,
    /** The timeline line is drawn up to the point this share of the way down the viewport. */
    timelineDrawLine: 0.6,
    /** The size calculator's result scales from this to 1 as it fades in. */
    resultScaleFrom: 0.96,
    /** 404 drawing: the second shoe rests tipped over by this angle, in degrees (it tips into it on load). */
    notFoundTipDeg: 16,
    /** Load staggers on content pages (FAQ list) stop growing after this many steps. */
    maxStaggerSteps: 6,
  },
  /** Phase 6b: the pinned materials story on the home page. */
  story: {
    /** Each panel image drifts up to this far sideways inside its frame (desktop). */
    imageDriftDesktopPx: 40,
    /** Phones: capped by rule 8. */
    imageDriftPhonePx: motionLimits.phoneParallaxMaxPx,
  },
  /**
   * Phase 7b step 5: the materials marquee no longer loops; its line slides
   * sideways with the page scroll only (structural), this many px per px
   * scrolled while it crosses the screen. Each group is wider than the screen
   * plus the whole slide, so no gap ever shows.
   */
  marquee: {
    scrollRatio: 0.4,
  },
} as const;
