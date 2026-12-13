"use client";
/**
 * Shared state for the bag's feedback (Phase 4): whether the cart drawer is
 * open and who opened it (focus returns there), the badge bounce, and a hold
 * that keeps the header in view while something points at it (the drawer,
 * a fly-to-cart flight). No React state outside: a tiny external store.
 */
import { useSyncExternalStore } from "react";

let drawerOpen = false;
let opener: HTMLElement | null = null;
let holds = 0;
const listeners = new Set<() => void>();
const bumps = typeof window === "undefined" ? null : new EventTarget();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Opens the drawer; focus returns to `from` (default: the focused element) when it closes. */
export function openCartDrawer(from?: HTMLElement | null) {
  if (drawerOpen) return;
  opener = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  drawerOpen = true;
  emit();
}

/** Closes the drawer. Pass returnFocus false when a link inside it navigates away. */
export function closeCartDrawer({ returnFocus = true }: { returnFocus?: boolean } = {}) {
  if (!drawerOpen) return;
  if (!returnFocus) opener = null;
  drawerOpen = false;
  emit();
}

export function cartDrawerOpener(): HTMLElement | null {
  return opener;
}

export function useCartDrawerOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => drawerOpen,
    () => false,
  );
}

/** Keeps the header from hiding on scroll until the returned function is called. */
export function holdHeader(): () => void {
  holds += 1;
  emit();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds -= 1;
    emit();
  };
}

/** True while the drawer is open or a hold is active: the header must stay in view. */
export function isHeaderHeld(): boolean {
  return drawerOpen || holds > 0;
}

/** Subscribes to drawer and hold changes (the header shows itself when held). */
export function onCartUiChange(listener: () => void): () => void {
  return subscribe(listener);
}

/** The header badge bounces once (after a flight lands, or straight after an add under reduced motion). */
export function bumpBadge() {
  bumps?.dispatchEvent(new Event("bump"));
}

export function onBadgeBump(listener: () => void): () => void {
  bumps?.addEventListener("bump", listener);
  return () => bumps?.removeEventListener("bump", listener);
}
