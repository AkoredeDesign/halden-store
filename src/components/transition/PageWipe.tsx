"use client";
/**
 * Page-change wipe (structural layer; MOTION.md "Page change").
 *
 * A sand panel crosses the screen in --motion-duration-wipe (450 ms) in total:
 * it covers from the left in half the time (ease-in-out), the navigation runs
 * while the page is covered, and it uncovers to the right in the other half
 * once the new page has committed. Then focus moves to the new page's main
 * heading (or the main landmark), so keyboard and screen-reader users start at
 * the top; Next's route announcer reads the new title.
 *
 * Safety:
 * - Only links that ask for it (TransitionLink) wipe; back and forward, hash
 *   links, modifier-clicks and reduced motion navigate normally.
 * - The panel never takes pointer events, and a failsafe removes it
 *   motionLimits.wipeFailsafeMs (1.5 s) after it started, whatever happened.
 * - Web Animations API with the motion tokens (transform only), so the layout
 *   never loads GSAP. If the API is missing, the link navigates normally.
 */
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { easing, motionLimits, ms } from "@/lib/motion";
import { registerWipe } from "@/lib/page-wipe";
import { prefersReducedMotion } from "@/lib/reveal";
import styles from "./PageWipe.module.css";

type Phase = "idle" | "covering" | "covered" | "revealing";

const OFF_LEFT = "translate3d(-100%, 0, 0)";
const ON = "translate3d(0, 0, 0)";
const OFF_RIGHT = "translate3d(100%, 0, 0)";

/** Moves focus to the new page's main heading, or the main landmark. */
function focusMainHeading() {
  const main = document.getElementById("main");
  const heading = main?.querySelector<HTMLElement>("h1");
  const target = heading ?? main;
  if (!target) return;
  if (heading && !heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}

export function PageWipe() {
  const panelRef = useRef<HTMLDivElement>(null);
  const phase = useRef<Phase>("idle");
  const animation = useRef<Animation | null>(null);
  const failsafe = useRef(0);
  const pathname = usePathname();
  const lastPath = useRef(pathname);
  const arrived = useRef(false);
  /** Set by the setup effect: uncovers once the new page has committed. */
  const revealRef = useRef<() => void>(() => {});

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || typeof panel.animate !== "function") return;
    const half = ms("--motion-duration-wipe") / 2;
    const ease = easing("--motion-ease-in-out");

    const finish = () => {
      window.clearTimeout(failsafe.current);
      animation.current?.cancel();
      animation.current = null;
      phase.current = "idle";
      panel.removeAttribute("data-active");
    };

    const reveal = () => {
      phase.current = "revealing";
      const run = panel.animate([{ transform: ON }, { transform: OFF_RIGHT }], { duration: half, easing: ease, fill: "forwards" });
      animation.current = run;
      run.finished.then(finish, finish);
      focusMainHeading();
    };

    revealRef.current = () => {
      if (phase.current === "covered") reveal();
      else if (phase.current === "covering") arrived.current = true;
    };

    registerWipe((navigate) => {
      if (phase.current !== "idle" || prefersReducedMotion()) return false;
      phase.current = "covering";
      arrived.current = false;
      panel.setAttribute("data-active", "");
      window.clearTimeout(failsafe.current);
      failsafe.current = window.setTimeout(finish, motionLimits.wipeFailsafeMs);
      const run = panel.animate([{ transform: OFF_LEFT }, { transform: ON }], { duration: half, easing: ease, fill: "forwards" });
      animation.current = run;
      run.finished.then(
        () => {
          if (phase.current !== "covering") return;
          phase.current = "covered";
          navigate();
          if (arrived.current) reveal();
        },
        () => {
          // Cancelled (failsafe): still navigate, without the panel.
          navigate();
        },
      );
      return true;
    });
    return () => {
      registerWipe(null);
      finish();
    };
  }, []);

  // A committed page change: uncover (after a wipe) or just move focus (any other navigation).
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (phase.current === "idle") focusMainHeading();
    else revealRef.current();
  }, [pathname]);

  return <div ref={panelRef} className={styles.wipe} aria-hidden="true" data-page-wipe="" />;
}
