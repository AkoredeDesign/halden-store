"use client";
/**
 * The favourite heart (Phase 6b), on product cards and the product page. A
 * toggle button (aria-pressed) that saves the product in the colour showing
 * (src/lib/favourites-store.ts; browser only, nothing is sent). On press the
 * heart pops (scale and opacity, fast token, feedback layer) and one shared
 * live region says "Added to favourites" or "Removed from favourites"
 * (FavouritesAnnouncer). The pop plays only on a press, never when a stored
 * favourite appears after hydration. Reduced motion: no pop.
 */
import { useRef } from "react";
import { toggleFavourite, useIsFavourite } from "@/lib/favourites-store";
import { prefersReducedMotion } from "@/lib/reveal";
import type { ColourHandle, ProductHandle } from "@/types";
import styles from "./FavouriteButton.module.css";

interface FavouriteButtonProps {
  handle: ProductHandle;
  title: string;
  colour: ColourHandle;
  className?: string;
  /** Icon size in px (20 on cards, 24 on the product page). */
  size?: number;
  /** Shows "Save to favourites" / "Saved" beside the heart (product page). */
  withLabel?: boolean;
}

export function FavouriteButton({ handle, title, colour, className, size = 20, withLabel = false }: FavouriteButtonProps) {
  const favourite = useIsFavourite(handle);
  const iconRef = useRef<SVGSVGElement>(null);

  const onClick = () => {
    toggleFavourite(handle, colour);
    const icon = iconRef.current;
    if (!icon || prefersReducedMotion()) return;
    icon.removeAttribute("data-pop");
    void icon.getBoundingClientRect();
    icon.setAttribute("data-pop", "");
  };

  return (
    <button
      type="button"
      className={[styles.button, withLabel ? styles.labelled : "", className].filter(Boolean).join(" ")}
      aria-pressed={favourite}
      aria-label={withLabel ? undefined : `Save ${title} to favourites`}
      onClick={onClick}
      data-favourite-button={handle}
    >
      <svg
        ref={iconRef}
        className={styles.icon}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        onAnimationEnd={(event) => event.currentTarget.removeAttribute("data-pop")}
      >
        <path
          className={styles.outline}
          d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path className={styles.fill} d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" fill="currentColor" />
      </svg>
      {withLabel ? (
        <span className={styles.text}>
          {favourite ? "Saved" : "Save to favourites"}
          <span className="visually-hidden">{`: ${title}`}</span>
        </span>
      ) : null}
    </button>
  );
}
