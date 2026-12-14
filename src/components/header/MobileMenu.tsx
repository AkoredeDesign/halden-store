"use client";
/**
 * Phone menu: a full-height sand panel that slides in from the right
 * (feedback layer, transform only). Modal dialog with a focus trap, Escape to
 * close, scroll lock, 44 px targets, current-page marking, and focus returned
 * to the menu button on close. Closed, it is inert and visibility: hidden, so
 * nothing inside can be reached.
 */
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { useEffect, useRef, type RefObject } from "react";
import { bagHref, isCurrent, primaryNav } from "@/data/navigation";
import { CONCEPT_NOTICE } from "@/data/store";
import { CloseIcon } from "./icons";
import styles from "./MobileMenu.module.css";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface MobileMenuProps {
  open: boolean;
  pathname: string;
  bagLabel: string;
  /** Saved favourites (Phase 6b). */
  favourites: number;
  returnFocusTo: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}

export function MobileMenu({ open, pathname, bagLabel, favourites, returnFocusTo, onClose }: MobileMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Focus in on open, back to the menu button on close.
  useEffect(() => {
    if (open) {
      closeRef.current?.focus();
      wasOpen.current = true;
    } else if (wasOpen.current) {
      wasOpen.current = false;
      returnFocusTo.current?.focus();
    }
  }, [open, returnFocusTo]);

  // Scroll lock while open.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  // Escape closes; Tab stays inside the panel.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !panelRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panelRef.current.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // Close when the route changes (a link inside was followed).
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current !== pathname && open) onClose();
    lastPath.current = pathname;
  }, [pathname, open, onClose]);

  return (
    <div
      ref={panelRef}
      id="mobile-menu"
      className={styles.panel}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      data-open={open}
      inert={!open}
    >
      <div className={styles.top}>
        <Link href="/" className={styles.wordmark} onClick={onClose}>
          Halden
        </Link>
        <button ref={closeRef} type="button" className={styles.close} onClick={onClose}>
          <CloseIcon />
          <span className="visually-hidden">Close menu</span>
        </button>
      </div>
      <nav aria-label="Menu">
        <ul className={styles.list}>
          {primaryNav.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className={styles.link}
                aria-current={isCurrent(pathname, link.href) ? "page" : undefined}
                onClick={onClose}
              >
                {link.label}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/favourites"
              className={styles.link}
              aria-label={`Favourites, ${favourites} saved`}
              aria-current={isCurrent(pathname, "/favourites") ? "page" : undefined}
              onClick={onClose}
            >
              Favourites <span className={styles.count} aria-hidden="true">{favourites}</span>
            </Link>
          </li>
          <li>
            <Link
              href={bagHref}
              className={styles.link}
              aria-label={bagLabel}
              aria-current={isCurrent(pathname, bagHref) ? "page" : undefined}
              onClick={onClose}
            >
              Bag
            </Link>
          </li>
        </ul>
      </nav>
      <p className={styles.notice}>{CONCEPT_NOTICE}</p>
    </div>
  );
}
