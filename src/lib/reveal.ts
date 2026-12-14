/**
 * Simple reveals (structural layer) with IntersectionObserver, no GSAP. Used
 * where GSAP is not loaded (the footer wordmark, which is on every page).
 * Scroll-linked scenes and the GSAP Reveal live in src/lib/motion-reveal.tsx.
 * Full spec: MOTION.md.
 *
 * Motion rules this helper enforces (numbers refer to MOTION.md, "Rules"):
 *  1. Plays once: each element is unobserved after its first reveal.
 *  2. Never use reveals on price, size picker or buy button for longer than
 *     motionLimits.maxHiddenMs (600 ms).
 *  3. Transform and opacity only: the CSS for [data-reveal] in globals.css
 *     touches nothing else.
 *  5. No layout shift: hidden elements keep their box (opacity, not display).
 *  6. Reduced motion: nothing is hidden; every target is shown at once, so no
 *     content waits for a scroll. useReducedMotion() lets script skip motion.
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
import { motionMedia } from "./motion";

export const REVEAL_ATTRIBUTE = "data-reveal";

export type RevealState = "pending" | "visible";

export interface RevealOptions {
  /** Margin around the viewport; negative bottom reveals a little after entry. */
  rootMargin?: string;
  /** Share of the element that must be visible. */
  threshold?: number;
}

/** Hook options: settleInView leaves targets already on screen at mount as they are (see settleInView). */
export interface RevealHookOptions extends RevealOptions {
  settleInView?: boolean;
}

function isOnScreen(element: Element): boolean {
  const rect = element.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < window.innerHeight;
}

/**
 * Marks targets that are already on screen as "visible" before any reveal
 * starts (Phase 6a). Server-rendered content in the first screen is painted
 * before the script runs; hiding it at hydration only to fade it back in
 * would flash. Only content that enters later reveals.
 */
export function settleInView(elements: Iterable<Element>) {
  if (typeof window === "undefined") return;
  for (const element of elements) if (isOnScreen(element)) setState(element, "visible");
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
  if (typeof window === "undefined" || !("IntersectionObserver" in window) || prefersReducedMotion()) {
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
export function useReveal<T extends Element>(options?: RevealHookOptions) {
  const ref = useRef<T>(null);
  const rootMargin = options?.rootMargin;
  const threshold = options?.threshold;
  const settle = options?.settleInView ?? false;

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const targets = [
      ...(node.hasAttribute(REVEAL_ATTRIBUTE) ? [node] : []),
      ...Array.from(node.querySelectorAll(`[${REVEAL_ATTRIBUTE}]`)),
    ];
    if (settle) settleInView(targets);
    return observeReveals(targets, { rootMargin, threshold });
  }, [rootMargin, threshold, settle]);

  return ref;
}

const REDUCED_MOTION_QUERY = motionMedia.reduced;

/** Reads the preference right now (for effects; false on the server). */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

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

/** Alias with the name used in the Phase 1 brief. */
export const usePrefersReducedMotion = useReducedMotion;

/**
 * Group reveal: watches the CONTAINER and reveals its [data-reveal] children
 * (staggered by --reveal-index) the first time the container enters. Use it
 * when children start outside a clipping box (letters rising from below a
 * line), where observing each child would never fire.
 */
export function observeGroupReveal(container: Element, options: RevealOptions = {}): () => void {
  const targets = Array.from(container.querySelectorAll(`[${REVEAL_ATTRIBUTE}]`));
  if (typeof window === "undefined" || !("IntersectionObserver" in window) || prefersReducedMotion()) {
    targets.forEach((element) => setState(element, "visible"));
    return () => {};
  }
  targets.forEach((element) => {
    if (element.getAttribute(REVEAL_ATTRIBUTE) !== "visible") setState(element, "pending");
  });
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      targets.forEach((element) => setState(element, "visible"));
      observer.disconnect();
    },
    { ...DEFAULT_OPTIONS, ...options },
  );
  observer.observe(container);
  return () => observer.disconnect();
}

/** Ref hook form of observeGroupReveal. */
export function useGroupReveal<T extends Element>(options?: RevealHookOptions) {
  const ref = useRef<T>(null);
  const rootMargin = options?.rootMargin;
  const threshold = options?.threshold;
  const settle = options?.settleInView ?? false;
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (settle && isOnScreen(node)) {
      node.querySelectorAll(`[${REVEAL_ATTRIBUTE}]`).forEach((element) => setState(element, "visible"));
      return;
    }
    return observeGroupReveal(node, { rootMargin, threshold });
  }, [rootMargin, threshold, settle]);
  return ref;
}

/**
 * Play-once state for a scene that runs when it first enters the screen
 * (Phase 5 reviews: bars, fit marker, first page of cards). Sets
 * data-play="pending" now (CSS may hide or pre-position under it), "run" the
 * first time the element is on screen (CSS animations start), and calls onRun.
 * Reduced motion or no IntersectionObserver: "done" at once, nothing hidden.
 * Without JavaScript no state is set, so CSS keyed on it never hides content.
 */
export function observePlayOnce(element: Element, options: RevealOptions & { onRun?: () => void } = {}): () => void {
  const state = element.getAttribute("data-play");
  if (state === "run" || state === "done") return () => {};
  if (!("IntersectionObserver" in window) || prefersReducedMotion()) {
    element.setAttribute("data-play", "done");
    return () => {};
  }
  element.setAttribute("data-play", "pending");
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      // Someone may have settled it meanwhile ("done"): then it never plays.
      if (element.getAttribute("data-play") !== "pending") return;
      element.setAttribute("data-play", "run");
      options.onRun?.();
    },
    { rootMargin: options.rootMargin ?? DEFAULT_OPTIONS.rootMargin, threshold: options.threshold ?? 0 },
  );
  observer.observe(element);
  return () => observer.disconnect();
}
