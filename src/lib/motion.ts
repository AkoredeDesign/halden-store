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
  "--motion-duration-ambient-drift": "8000ms",
  "--motion-stagger-min": "60ms",
  "--motion-stagger": "70ms",
  "--motion-stagger-max": "80ms",
  "--motion-ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
  "--motion-ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)",
  "--motion-ease-linear": "linear",
} as const;

export type MotionTokenName = keyof typeof motionTokens;

type DurationTokenName = Extract<MotionTokenName, `--motion-duration-${string}` | `--motion-stagger${string}`>;
type EasingTokenName = Extract<MotionTokenName, `--motion-ease-${string}`>;

/** Duration or stagger token as a number of milliseconds, for script-driven motion. */
export function ms(name: DurationTokenName): number {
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

/** Non-timing motion limits from the brief (rules 2 and 8). */
export const motionLimits = {
  /** Price, size picker and buy button are never hidden longer than this. */
  maxHiddenMs: 600,
  /** Parallax travel cap on phones, in px. */
  phoneParallaxMaxPx: 24,
  /** The pinned section runs only on viewports taller than this, in px. */
  pinMinViewportHeightPx: 600,
} as const;
