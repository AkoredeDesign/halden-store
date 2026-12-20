"use client";
/**
 * Materials story (signature layer, Phase 6b): the one pinned section on the
 * site. Three panels (suede, stitching, sole) slide in sideways as the visitor
 * scrolls down; a progress line with three ticks follows, and each image
 * drifts a little inside its frame (parallax). Full rules: MOTION.md, "Built
 * in Phase 6b".
 *
 * How the pin works without layout shift: the section's own height is
 * reserved in CSS from the first paint (2.5 small viewport heights, the
 * scroll length), and the stage inside it is `position: sticky`. GSAP's
 * ScrollTrigger then maps the scroll through that reserved length to the
 * panels' slide. GSAP's own pin spacer is not used: it is added by script,
 * after the first paint, and would push everything below it down.
 *
 * Pinned only when ALL hold (CSS and script check the same conditions):
 * JavaScript ran (html.js-scene, SCENE_CLASS: not html.js, which the 4 s reveal
 * failsafe may remove while a slow network is still loading the scripts and
 * so collapse the pinned layout mid-load), no reduced-motion preference, viewport taller than
 * 600 px (motionLimits.pinMinViewportHeightPx), and the GSAP setup did not
 * fail. Otherwise the panels are a plain stacked list. Text is always in the
 * DOM in reading order; Tab into a panel's link scrolls the page to that panel.
 * Cleanup on unmount (route change) kills the trigger and removes every
 * inline style the scene set.
 */
import Image from "next/image";
import { useRef, type CSSProperties } from "react";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import type { MaterialsPanel } from "@/data/materials-story";
import { easeInOut, gsap, ScrollTrigger } from "@/lib/gsap";
import type { ResolvedImage } from "@/lib/images";
import { SCENE_CLASS } from "@/lib/motion-attributes";
import { motionMedia, motionScene } from "@/lib/motion";
import { useGsapContext } from "@/lib/use-gsap-context";
import styles from "./MaterialsStory.module.css";

export interface MaterialsStoryPanel extends MaterialsPanel {
  image: ResolvedImage;
}

interface MaterialsStoryProps {
  eyebrow: string;
  title: string;
  panels: readonly MaterialsStoryPanel[];
}

const story = motionScene.story;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Sets up the pinned scene; returns its cleanup. Throws if the markup is not as expected. */
function pinScene(section: HTMLElement): () => void {
  const viewport = section.querySelector<HTMLElement>("[data-story-viewport]");
  const track = section.querySelector<HTMLElement>("[data-story-track]");
  const fill = section.querySelector<HTMLElement>("[data-story-fill]");
  const panels = Array.from(section.querySelectorAll<HTMLElement>("[data-story-panel]"));
  const drifts = Array.from(section.querySelectorAll<HTMLElement>("[data-story-drift]"));
  const ticks = Array.from(section.querySelectorAll<HTMLElement>("[data-story-tick]"));
  if (!viewport || !track || !fill || panels.length < 2) throw new Error("Materials story markup is incomplete");

  const steps = panels.length - 1;
  const phone = window.matchMedia(motionMedia.phone);
  const setTrackX = gsap.quickSetter(track, "x", "px") as (value: number) => void;
  const setFill = gsap.quickSetter(fill, "scaleX") as (value: number) => void;
  const setDrift = drifts.map((drift) => gsap.quickSetter(drift, "x", "px") as (value: number) => void);
  let current = -1;

  const render = (progress: number) => {
    // Each step between two panels eases in and out, so every panel comes to rest.
    const raw = progress * steps;
    const step = Math.min(steps - 1, Math.floor(raw));
    const position = step + easeInOut(raw - step);
    setTrackX(-position * viewport.clientWidth);
    setFill(progress);
    const drift = phone.matches ? story.imageDriftPhonePx : story.imageDriftDesktopPx;
    setDrift.forEach((set, index) => set(clamp(index - position, -1, 1) * drift));
    const nearest = Math.round(position);
    if (nearest !== current) {
      current = nearest;
      panels.forEach((panel, index) => panel.toggleAttribute("data-current", index === nearest));
      ticks.forEach((tick, index) => tick.toggleAttribute("data-active", index <= nearest));
    }
  };

  const trigger = ScrollTrigger.create({
    trigger: section,
    start: "top top",
    end: "bottom bottom",
    invalidateOnRefresh: true,
    onUpdate: (self) => render(self.progress),
    onRefresh: (self) => render(self.progress),
  });

  // Tab into a panel (its link): scroll the page to where that panel rests.
  const onFocusIn = (event: FocusEvent) => {
    const panel = (event.target as Element).closest<HTMLElement>("[data-story-panel]");
    const index = panel ? panels.indexOf(panel) : -1;
    viewport.scrollLeft = 0;
    if (index < 0) return;
    const top = trigger.start + (index / steps) * (trigger.end - trigger.start);
    if (Math.abs(window.scrollY - top) > 1) window.scrollTo({ top, behavior: "instant" });
  };
  section.addEventListener("focusin", onFocusIn);

  section.setAttribute("data-story", "pinned");
  render(trigger.progress);

  return () => {
    section.removeEventListener("focusin", onFocusIn);
    trigger.kill();
    gsap.set([track, fill, ...drifts], { clearProps: "transform" });
    for (const element of [...panels, ...ticks]) {
      element.removeAttribute("data-current");
      element.removeAttribute("data-active");
    }
    if (section.getAttribute("data-story") === "pinned") section.setAttribute("data-story", "auto");
  };
}

export function MaterialsStory({ eyebrow, title, panels }: MaterialsStoryProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useGsapContext<HTMLElement>(
    (_context, section) => {
      ScrollTrigger.config({ ignoreMobileResize: true });
      const mm = gsap.matchMedia();
      mm.add(motionMedia.storyPinned, () => {
        // The CSS pins only under html.js-scene; if its failsafe removed it, stay stacked.
        if (!document.documentElement.classList.contains(SCENE_CLASS)) {
          section.setAttribute("data-story", "static");
          return undefined;
        }
        try {
          return pinScene(section);
        } catch {
          // The scene could not start: show the plain stacked layout instead.
          section.setAttribute("data-story", "static");
          return undefined;
        }
      });
      return () => mm.revert();
    },
    [],
    sectionRef,
  );

  const driftStyle = { "--story-drift": `${story.imageDriftDesktopPx}px` } as CSSProperties;

  return (
    <section
      ref={sectionRef}
      className={styles.section}
      aria-labelledby="materials-title"
      data-materials-story=""
      data-story="auto"
      style={driftStyle}
    >
      <div className={styles.stage} data-story-stage="">
        <div className={`container ${styles.head}`}>
          <div>
            <p className={styles.eyebrow}>{eyebrow}</p>
            <h2 id="materials-title" className={styles.title}>
              {title}
            </h2>
          </div>
          <div className={styles.progress} aria-hidden="true" data-story-progress="">
            <span className={styles.line}>
              <span className={styles.fill} data-story-fill="" />
            </span>
            <span className={styles.ticks}>
              {panels.map((panel) => (
                <span key={panel.id} className={styles.tick} data-story-tick="">
                  {panel.label}
                </span>
              ))}
            </span>
          </div>
        </div>
        <div className={styles.viewport} data-story-viewport="">
          <ol className={styles.track} data-story-track="">
            {panels.map((panel) => (
              <li key={panel.id} className={styles.panel} data-story-panel={panel.id} aria-labelledby={`story-${panel.id}`}>
                <div className={`container ${styles.panelInner}`}>
                  <div className={styles.copy}>
                    <p className={styles.label}>
                      <span className="visually-hidden">Material </span>
                      {panel.label}
                    </p>
                    <h3 id={`story-${panel.id}`} className={styles.panelTitle}>
                      {panel.title}
                    </h3>
                    <p className={styles.text}>{panel.text.join(" ")}</p>
                    <Link href={panel.link.href} className={styles.link}>
                      {panel.link.label}
                    </Link>
                  </div>
                  <div className={styles.media}>
                    <div className={styles.frame} data-image-slot={`story-${panel.id}`}>
                      <div className={styles.drift} data-story-drift="">
                        <Image
                          className={styles.image}
                          src={panel.image.src}
                          alt={panel.imageAlt}
                          width={panel.image.width}
                          height={panel.image.height}
                          sizes="(min-width: 1024px) 640px, 90vw"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
