/**
 * Simple reveals (structural layer) with IntersectionObserver, no GSAP.
 * Scroll-linked scenes (hero, materials story, parallax) arrive with GSAP in
 * Phase 1, after its licence is checked. Full spec: MOTION.md.
 *
 * Motion rules this helper enforces (numbers refer to MOTION.md, "Rules"):
 *  1. Plays once: each element is unobserved after its first reveal.
 *  2. Never use reveals on price, size picker or buy button for longer than
 *     motionLimits.maxHiddenMs (600 ms).
 *  3. Transform and opacity only: the CSS for [data-reveal] in globals.css
 *     touches nothing else.
 *  5. No layout shift: hidden elements keep their box (opacity, not display).
 *  6. Reduced motion: globals.css turns reveals into a 150 ms fade
 *     (--motion-duration-reduced); useReducedMotion() lets script skip motion.
 *  7. No JavaScript, no hiding: markup carries only `data-reveal`; the hidden
 *     "pending" state is set here, by script, so content without JS is visible.
 * Timing comes from tokens (src/lib/motion.ts and tokens.css); no magic numbers.
 *
 * Usage in a client component:
 *   const ref = useReveal<HTMLDivElement>();
 *   <div ref={ref} data-reveal>...</div>
 * Siblings stagger by --reveal-index (delay = --motion-stagger x index):
 *   <li data-reveal style={{ "--reveal-index": i }}>
 */
import { useEffect, useRef, useSyncExternalStore } from "react";

export const REVEAL_ATTRIBUTE = "data-reveal";

export type RevealState = "pending" | "visible";

export interface RevealOptions {
  /** Margin around the viewport; negative bottom reveals a little after entry. */
  rootMargin?: string;
  /** Share of the element that must be visible. */
  threshold?: number;
}

const DEFAULT_OPTIONS: Required<RevealOptions> = {
  rootMargin: "0px 0px -10% 0px",
  threshold: 0.15,
};

function setState(element: Element, state: RevealState) {
  element.setAttribute(REVEAL_ATTRIBUTE, state);
}

/**
 * Observes elements once. Marks them "pending" (hidden) now and "visible" the
 * first time they enter the viewport. Returns a cleanup function.
 */
export function observeReveals(elements: Iterable<Element>, options: RevealOptions = {}): () => void {
  const list = Array.from(elements);
  if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
    list.forEach((element) => setState(element, "visible"));
    return () => {};
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        setState(entry.target, "visible");
        observer.unobserve(entry.target);
      }
    },
    { ...DEFAULT_OPTIONS, ...options },
  );

  for (const element of list) {
    if (element.getAttribute(REVEAL_ATTRIBUTE) === "visible") continue;
    setState(element, "pending");
    observer.observe(element);
  }

  return () => observer.disconnect();
}

/** Reveals every [data-reveal] element inside a container, once. */
export function observeRevealsIn(container: ParentNode, options?: RevealOptions): () => void {
  return observeReveals(container.querySelectorAll(`[${REVEAL_ATTRIBUTE}]`), options);
}

/** Ref hook: reveals the element itself (when it has data-reveal) and its [data-reveal] children. */
export function useReveal<T extends Element>(options?: RevealOptions) {
  const ref = useRef<T>(null);
  const rootMargin = options?.rootMargin;
  const threshold = options?.threshold;

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const targets = [
      ...(node.hasAttribute(REVEAL_ATTRIBUTE) ? [node] : []),
      ...Array.from(node.querySelectorAll(`[${REVEAL_ATTRIBUTE}]`)),
    ];
    return observeReveals(targets, { rootMargin, threshold });
  }, [rootMargin, threshold]);

  return ref;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * True when the visitor asks for reduced motion. On the server and during
 * hydration it returns true, so nothing animates before the preference is known.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => true,
  );
}
