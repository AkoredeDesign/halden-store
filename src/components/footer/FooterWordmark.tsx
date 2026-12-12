"use client";
/**
 * Giant footer wordmark (signature layer): the letters reveal one by one the
 * first time it enters the screen. Uses the IntersectionObserver reveal
 * (src/lib/reveal.ts) with CSS transitions, not GSAP, because the footer is on
 * every page. Without JS, or with reduced motion, the letters are just there.
 */
import type { CSSProperties } from "react";
import { useGroupReveal } from "@/lib/reveal";
import styles from "./Footer.module.css";

const WORD = "HALDEN";

export function FooterWordmark() {
  const ref = useGroupReveal<HTMLParagraphElement>({ threshold: 0.3, rootMargin: "0px" });
  return (
    <p ref={ref} className={styles.wordmark} aria-hidden="true">
      {WORD.split("").map((letter, index) => (
        <span key={index} className={styles.letter} data-reveal="" style={{ "--reveal-index": index } as CSSProperties}>
          {letter}
        </span>
      ))}
    </p>
  );
}
