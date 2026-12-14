"use client";
/**
 * Reveals every [data-reveal] element inside it once, as it enters the screen
 * (src/lib/reveal.ts: IntersectionObserver and CSS transitions, no GSAP). Lets
 * server-rendered sections mark their parts with data-reveal (and
 * --reveal-index for a stagger) without becoming client components.
 *
 * `group`: the children reveal together, staggered, when the scope itself
 * enters (cards in a row), instead of one by one.
 */
import type { CSSProperties, ElementType, ReactNode } from "react";
import { useGroupReveal, useReveal } from "@/lib/reveal";

interface RevealScopeProps {
  as?: ElementType;
  group?: boolean;
  className?: string;
  style?: CSSProperties;
  id?: string;
  "aria-labelledby"?: string;
  children: ReactNode;
}

export function RevealScope({ as = "div", group = false, children, ...rest }: RevealScopeProps) {
  // Content already on screen at hydration stays put (no flash); the rest reveals on entry.
  const single = useReveal<HTMLElement>({ settleInView: true });
  const grouped = useGroupReveal<HTMLElement>({ settleInView: true });
  const ref = group ? grouped : single;
  // The hook not chosen gets no element, so its effect does nothing.
  const Tag = as;
  return (
    <Tag ref={ref} {...rest}>
      {children}
    </Tag>
  );
}
