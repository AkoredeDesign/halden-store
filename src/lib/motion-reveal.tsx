"use client";
/**
 * GSAP reveals (structural layer), once only. Full spec: MOTION.md.
 *
 *   <Reveal from="left">...</Reveal>                       the wrapper itself
 *   <Reveal items stagger>                                  every [data-motion-reveal] inside
 *     <li data-motion-reveal data-motion-from="right" />    per-item direction override
 *   </Reveal>
 *
 * How it stays safe (MOTION.md rules 1, 3, 5, 6, 7):
 * - Targets carry data-motion-reveal in the server HTML. CSS hides them only
 *   under html.js AND prefers-reduced-motion: no-preference (globals.css), so
 *   without JavaScript or with reduced motion everything is visible.
 * - Once revealed, a target gets data-motion-done and GSAP's inline styles are
 *   cleared, so nothing keeps a transform. The ScrollTrigger uses once: true.
 * - Under reduced motion nothing is hidden or moved: targets are marked done.
 * - Transform and opacity only; hidden targets keep their box (no layout shift).
 * - Side slides travel motionScene.reveal.slideViewportShare of the viewport
 *   width; the section that holds them clips overflow so nothing scrolls sideways.
 */
import { useRef, type CSSProperties, type ElementType, type ReactNode, type RefObject } from "react";
import { gsap, ScrollTrigger } from "./gsap";
import { motionScene, px, seconds } from "./motion";
import { prefersReducedMotion } from "./reveal";
import { useGsapContext } from "./use-gsap-context";

export type RevealFrom = "left" | "right" | "up" | "none";

export const REVEAL_TARGET = "data-motion-reveal";
export const REVEAL_DONE = "data-motion-done";
export const REVEAL_FROM = "data-motion-from";

export interface RevealMotionOptions {
  from?: RevealFrom;
  /** Reveal every [data-motion-reveal] inside the container instead of the container. */
  items?: boolean;
  /** Stagger siblings by the --motion-stagger token. */
  stagger?: boolean;
  /** ScrollTrigger start; default motionScene.reveal.start. */
  start?: string;
}

function fromVars(from: RevealFrom): gsap.TweenVars {
  switch (from) {
    case "left":
      return { x: () => -window.innerWidth * motionScene.reveal.slideViewportShare };
    case "right":
      return { x: () => window.innerWidth * motionScene.reveal.slideViewportShare };
    case "up":
      return { y: px("--motion-distance-rise") };
    case "none":
      return {};
  }
}

function markDone(targets: Element[]) {
  for (const target of targets) target.setAttribute(REVEAL_DONE, "");
}

/** Reveals targets once when the trigger enters. Call inside a gsap context. */
export function revealOnce(trigger: Element, targets: Element[], options: RevealMotionOptions = {}) {
  const pending = targets.filter((target) => !target.hasAttribute(REVEAL_DONE));
  if (!pending.length) return;
  if (prefersReducedMotion()) {
    markDone(pending);
    return;
  }

  const groups = new Map<RevealFrom, Element[]>();
  for (const target of pending) {
    const from = (target.getAttribute(REVEAL_FROM) as RevealFrom | null) ?? options.from ?? "up";
    groups.set(from, [...(groups.get(from) ?? []), target]);
  }

  const stagger = options.stagger ? seconds("--motion-stagger") : 0;
  for (const [from, group] of groups) gsap.set(group, { opacity: 0, ...fromVars(from) });

  ScrollTrigger.create({
    trigger,
    start: options.start ?? motionScene.reveal.start,
    once: true,
    onEnter: () => {
      let index = 0;
      for (const [, group] of groups) {
        const offset = index * stagger;
        index += group.length;
        gsap.to(group, {
          opacity: 1,
          x: 0,
          y: 0,
          duration: seconds("--motion-duration-slow"),
          stagger,
          delay: offset,
          onComplete: () => {
            markDone(group);
            gsap.set(group, { clearProps: "opacity,transform" });
          },
        });
      }
    },
  });
}

/** Hook form: reveals the container (or its items) once. Pass a ref to reuse one. */
export function useReveal<T extends Element>(options: RevealMotionOptions = {}, ref?: RefObject<T | null>) {
  const { from, items, stagger, start } = options;
  return useGsapContext<T>(
    (_context, node) => {
      const targets = items ? Array.from(node.querySelectorAll(`[${REVEAL_TARGET}]`)) : [node];
      revealOnce(node, targets, { from, stagger, start });
    },
    [from, items, stagger, start],
    ref,
  );
}

interface RevealProps extends RevealMotionOptions {
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  id?: string;
  "aria-labelledby"?: string;
}

/** Component form of useReveal. Server-rendered markup is fully visible without JS. */
export function Reveal({ as = "div", from = "up", items = false, stagger = false, start, children, ...rest }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  useReveal<HTMLElement>({ from, items, stagger, start }, ref);
  const Tag = as;
  const targetProps = items ? {} : { [REVEAL_TARGET]: "", [REVEAL_FROM]: from };
  return (
    <Tag {...rest} {...targetProps} ref={ref}>
      {children}
    </Tag>
  );
}
