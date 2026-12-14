"use client";
/**
 * Page heading that reveals word by word on load (structural layer; MOTION.md,
 * "Built in Phase 6a"). CSS keyframes, no GSAP.
 *
 * - The heading is split into words only once the web fonts are ready (at
 *   most motionLimits.maxHiddenMs), as on the collection header, so no word
 *   box is laid out in the fallback face and moved by the font swap (layout
 *   shift 0 on phones).
 * - Until then the unsplit text is held invisible by a CSS animation of the
 *   slow token (600 ms, equal to maxHiddenMs). If it has already ended when
 *   the split comes (slow network), the words appear in place without moving,
 *   so nothing hides twice.
 * - The words rise from below their line (transform and opacity), with the
 *   stagger token. Once only: the animation runs on mount, never on scroll.
 * - Reduced motion: no hold, no rise. No JavaScript: html.js is never added,
 *   so the CSS never hides anything.
 * - Screen readers read the full heading once (visually hidden text); the
 *   visual words are aria-hidden.
 */
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { motionLimits, motionScene } from "@/lib/motion";
import styles from "./WordReveal.module.css";

type Phase = "whole" | "animate" | "static";

export function WordReveal({ text }: { text: string }) {
  const wholeRef = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<Phase>("whole");

  useEffect(() => {
    let live = true;
    const split = () => {
      if (!live) return;
      live = false;
      const hold = wholeRef.current?.getAnimations?.() ?? [];
      // Still held invisible: play the rise. Already shown: stay still.
      const stillHeld = hold.some((animation) => animation.playState === "running");
      setPhase(stillHeld || hold.length === 0 ? "animate" : "static");
    };
    const timer = window.setTimeout(split, motionLimits.maxHiddenMs);
    document.fonts?.ready.then(split);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, []);

  const words = text.split(" ");
  const style = { "--word-rise": `${motionScene.content.headingRiseYPercent}%` } as CSSProperties;

  return (
    <>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true" className={styles.words} style={style} data-word-reveal={phase}>
        {phase === "whole" ? (
          <span ref={wholeRef} className={styles.whole}>
            {text}
          </span>
        ) : (
          words.map((word, index) => (
            <Fragment key={index}>
              <span className={styles.mask}>
                <span className={styles.word} style={{ "--word-index": index } as CSSProperties}>
                  {word}
                </span>
              </span>
              {index < words.length - 1 ? " " : null}
            </Fragment>
          ))
        )}
      </span>
    </>
  );
}
