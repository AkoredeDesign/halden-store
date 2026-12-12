"use client";
/**
 * useGsapContext: runs a setup function inside a gsap.context scoped to a
 * ref, and reverts everything it created (tweens, timelines, ScrollTriggers,
 * matchMedia) on unmount or when deps change. Inline styles GSAP set are
 * removed by the revert, so nothing is left behind.
 */
import { useEffect, useRef, type DependencyList, type RefObject } from "react";
import { ensureGsap, gsap } from "./gsap";

export type GsapContext = ReturnType<typeof gsap.context>;

export function useGsapContext<T extends Element>(
  setup: (context: GsapContext, scope: T) => void | (() => void),
  deps: DependencyList = [],
  scope?: RefObject<T | null>,
): RefObject<T | null> {
  const ownRef = useRef<T>(null);
  const ref = scope ?? ownRef;
  // Keep the latest setup without re-running the effect on every render.
  const setupRef = useRef(setup);
  useEffect(() => {
    setupRef.current = setup;
  });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    ensureGsap();
    let cleanup: void | (() => void);
    const context = gsap.context((self) => {
      cleanup = setupRef.current(self, node);
    }, node);
    return () => {
      if (typeof cleanup === "function") cleanup();
      context.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps are the caller's
  }, deps);

  return ref;
}
