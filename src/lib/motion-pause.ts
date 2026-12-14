"use client";
/**
 * One shared "pause motion" state (WCAG 2.2.2: moving content that lasts more
 * than 5 seconds needs a pause). The marquee's pause button sets it; every
 * ambient animation stops while it is on (marquee, hero shoe shadow drift),
 * through the html[data-motion-paused] attribute in CSS.
 *
 * Kept in memory for the visit (it survives client navigation, not a reload).
 */
import { useSyncExternalStore } from "react";

export const MOTION_PAUSED_ATTRIBUTE = "data-motion-paused";

let paused = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setMotionPaused(next: boolean) {
  paused = next;
  document.documentElement.toggleAttribute(MOTION_PAUSED_ATTRIBUTE, next);
  for (const listener of listeners) listener();
}

/** The current pause state, for script-driven scenes (the materials story parallax, Phase 6b). */
export function isMotionPaused(): boolean {
  return paused;
}

/** Calls listener whenever the pause state changes; returns the unsubscribe. */
export function onMotionPauseChange(listener: () => void): () => void {
  return subscribe(listener);
}

export function useMotionPaused(): [boolean, (next: boolean) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => paused,
    () => false,
  );
  return [value, setMotionPaused];
}
