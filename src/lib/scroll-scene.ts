"use client";
/**
 * Light scroll-linked scenes (content pages, Phase 6a; the home marquee,
 * Phase 7b step 5), without
 * GSAP: one passive scroll listener per scene, work batched into one
 * requestAnimationFrame, and only while the element is near the screen
 * (IntersectionObserver). Transform only. Full spec: MOTION.md.
 *
 * - useParallax: an image drifts against the scroll inside a frame that clips
 *   it (rule 8: at most motionLimits.phoneParallaxMaxPx on phones). The drift
 *   box is taller than the frame by the drift, so no edge ever shows.
 * - useScrollDraw: a line is drawn (scaleY) as the reader scrolls through a
 *   timeline. It only ever grows, so it is drawn once (rule 1).
 * - useScrollSlide: a row slides sideways with the page scroll (the materials
 *   marquee). It moves only while the visitor scrolls, never by itself.
 *
 * Reduced motion: none of them runs (no parallax; the line is drawn in full by CSS).
 * No JavaScript: nothing runs; CSS shows the resting state (line drawn).
 */
import { useEffect, useRef, type RefObject } from "react";
import { motionMedia, motionScene } from "./motion";
import { prefersReducedMotion } from "./reveal";

/** Runs `frame` on scroll and resize, at most once per animation frame, while `element` is near the screen. */
function onScrollFrames(element: Element, frame: () => void): () => void {
  let queued = 0;
  let active = false;
  const schedule = () => {
    if (!active || queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      frame();
    });
  };
  const observer = new IntersectionObserver((entries) => {
    active = entries.some((entry) => entry.isIntersecting);
    schedule();
  });
  observer.observe(element);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  return () => {
    observer.disconnect();
    cancelAnimationFrame(queued);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  };
}

/**
 * Parallax: the ref'd drift box (inside a clipping frame) moves from 0 to
 * +drift px as its frame travels from the bottom of the screen to the top.
 * CSS gives the drift box its extra height through --drift (set here too).
 */
export function useParallax<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const box = ref.current;
    const frame = box?.parentElement;
    if (!box || !frame || prefersReducedMotion()) return;
    const phone = window.matchMedia(motionMedia.phone);
    const drift = () => (phone.matches ? motionScene.content.imageDriftPhonePx : motionScene.content.imageDriftDesktopPx);
    return onScrollFrames(frame, () => {
      const rect = frame.getBoundingClientRect();
      const travel = window.innerHeight + rect.height;
      const progress = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / travel));
      box.style.transform = `translate3d(0, ${(progress * drift()).toFixed(2)}px, 0)`;
    });
  }, []);
  return ref;
}

/**
 * Scroll slide: the ref'd row moves left by motionScene.marquee.scrollRatio px
 * per px the page scrolls, counted from the moment its parent enters at the
 * bottom of the screen. Transform only; the parent clips it.
 */
export function useScrollSlide<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const row = ref.current;
    const frame = row?.parentElement;
    if (!row || !frame || prefersReducedMotion()) return;
    const update = () => {
      const travelled = Math.max(0, window.innerHeight - frame.getBoundingClientRect().top);
      row.style.transform = `translate3d(${(-travelled * motionScene.marquee.scrollRatio).toFixed(2)}px, 0, 0)`;
    };
    update();
    return onScrollFrames(frame, update);
  }, []);
  return ref;
}

/**
 * Scroll-drawn line: sets --draw (0 to 1) on the ref'd element as the line at
 * motionScene.content.timelineDrawLine of the viewport passes through it.
 * Never shrinks. Sets data-draw="live" so CSS knows script is drawing.
 */
export function useScrollDraw<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || prefersReducedMotion()) return;
    let drawn = 0;
    const update = () => {
      const rect = element.getBoundingClientRect();
      const line = window.innerHeight * motionScene.content.timelineDrawLine;
      const progress = Math.min(1, Math.max(0, (line - rect.top) / Math.max(1, rect.height)));
      if (progress <= drawn) return;
      drawn = progress;
      element.style.setProperty("--draw", drawn.toFixed(4));
    };
    element.style.setProperty("--draw", "0");
    element.setAttribute("data-draw", "live");
    update();
    return onScrollFrames(element, update);
  }, []);
  return ref;
}
