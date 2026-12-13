"use client";
/**
 * The add-to-bag button (DESIGN.md: the cognac pill is for add to bag only).
 * Used in the buy panel and in the sticky buy bar, with the same logic.
 *
 * - No size yet: it reads "Select a size"; pressing it asks for one
 *   (ProductView scrolls to the size picker, highlights it and announces).
 * - With a size: "Add to bag". After an add it morphs to a check with
 *   "Added" (crossfade and a small scale on the check, base token) for
 *   motionScene.product.addedHoldMs, then returns. The button keeps its size.
 * - Reduced motion: the labels swap at once.
 */
import type { Ref } from "react";
import { CheckIcon } from "./icons";
import styles from "./AddToBag.module.css";

interface AddButtonProps {
  ref?: Ref<HTMLButtonElement>;
  hasSize: boolean;
  added: boolean;
  /** Receives the pressed button (the fly-to-cart flight and focus return start there). */
  onPress: (button: HTMLButtonElement) => void;
  compact?: boolean;
}

export function AddButton({ ref, hasSize, added, onPress, compact = false }: AddButtonProps) {
  const label = hasSize ? "Add to bag" : "Select a size";
  return (
    <button
      ref={ref}
      type="button"
      className={`${styles.add} ${compact ? styles.compact : ""}`}
      data-state={added ? "added" : hasSize ? "ready" : "empty"}
      data-add-button=""
      onClick={(event) => onPress(event.currentTarget)}
    >
      <span className={styles.label} aria-hidden={added || undefined}>
        {label}
      </span>
      <span className={styles.done} aria-hidden={!added || undefined}>
        <CheckIcon className={styles.check} />
        Added
      </span>
    </button>
  );
}
