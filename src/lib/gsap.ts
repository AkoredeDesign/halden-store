"use client";
/**
 * The one entry point to GSAP (Standard "no charge" licence, checked in
 * Phase 1; see BUILD-PLAN.md). Import GSAP from here, never from "gsap"
 * directly, and only inside client components of pages that need scroll or
 * sequence motion. Server components, the header and the footer never import
 * this file, so pages without these scenes do not load GSAP.
 *
 * ScrollTrigger is registered once, on the client. Default easing and duration
 * come from the motion tokens (src/lib/motion.ts).
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { bezierEase, seconds } from "./motion";

declare global {
  interface Window {
    /** Set when the motion script has started; read by the no-flash failsafe in the layout. */
    __haldenMotionReady?: boolean;
  }
}

let registered = false;

/** Registers ScrollTrigger and the token defaults. Safe to call more than once. */
export function ensureGsap() {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: bezierEase("--motion-ease-out"), duration: seconds("--motion-duration-slow") });
  registered = true;
  window.__haldenMotionReady = true;
}

export const easeOut = bezierEase("--motion-ease-out");
export const easeInOut = bezierEase("--motion-ease-in-out");

export { gsap, ScrollTrigger };
