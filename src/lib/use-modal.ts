"use client";
/**
 * Modal behaviour for a panel that is always in the DOM (bottom sheet, menu):
 * focus moves in on open and back to the opener on close, Tab stays inside,
 * Escape closes, and the page behind cannot scroll. Same rules as the phone
 * menu (src/components/header/MobileMenu.tsx).
 */
import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ModalOptions {
  open: boolean;
  panelRef: RefObject<HTMLElement | null>;
  /** Receives focus when the panel opens (default: the first focusable element). */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Gets focus back when the panel closes. */
  returnFocusRef: RefObject<HTMLElement | null>;
  onClose: () => void;
}

export function useModal({ open, panelRef, initialFocusRef, returnFocusRef, onClose }: ModalOptions) {
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      const target = initialFocusRef?.current ?? panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
      target?.focus();
    } else if (wasOpen.current) {
      wasOpen.current = false;
      returnFocusRef.current?.focus();
    }
  }, [open, panelRef, initialFocusRef, returnFocusRef]);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const panel = panelRef.current;
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (item) => item.getClientRects().length > 0,
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, panelRef, onClose]);
}
