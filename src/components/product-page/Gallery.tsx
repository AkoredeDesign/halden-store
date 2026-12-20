"use client";
/**
 * Product gallery (feedback layer; MOTION.md "Product gallery").
 *
 * - Up to three views per colour (side, pair, detail). Every colour's image
 *   sits in each frame as a layer; the gallery's data-colour decides which
 *   layer shows, so a colour change crossfades in 320 ms (base token, opacity
 *   only). Frames keep a 4:5 box, so nothing shifts.
 * - One native scroll-snap track. Phones swipe it, with dot indicators that
 *   follow the scroll. From 1024 px a thumbnail rail sits beside it, and its
 *   active frame slides to the current thumbnail (transform only).
 * - Pointer devices (hover and a fine pointer): the image zooms about 2x and
 *   follows the cursor (transform only). Tap, click or Enter opens the
 *   full-screen lightbox (Lightbox.tsx).
 * - Reduced motion: no crossfade, no glide, no zoom transition.
 * - No JavaScript: the first colour's images are in the track; the dots and
 *   thumbnails are hidden (data-js-only).
 *
 * A colour in the URL (?colour=) is applied before first paint by the small
 * inline script after the gallery, so the first colour is never painted first
 * on such a URL. React applies the same colour on hydration.
 */
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { motionScene } from "@/lib/motion";
import { VIEW_NAMES, type ViewColour } from "@/lib/product-view";
import { prefersReducedMotion } from "@/lib/reveal";
import type { ColourHandle } from "@/types";
import { Lightbox } from "./Lightbox";
import styles from "./Gallery.module.css";

interface GalleryProps {
  title: string;
  colours: readonly ViewColour[];
  colour: ColourHandle;
}

/** Fine, hovering pointer (a mouse or trackpad): zoom follows the cursor. */
const ZOOM_QUERY = "(hover: hover) and (pointer: fine)";

/**
 * Runs before first paint (inline, right after the gallery): applies a valid
 * ?colour= to the gallery so the right colour is the first one painted.
 */
const colourScript = `(function(){var s=document.currentScript,g=s&&s.previousElementSibling;if(!g)return;var c=new URLSearchParams(location.search).get("colour");if(c&&(" "+g.getAttribute("data-colours")+" ").indexOf(" "+c+" ")>-1)g.setAttribute("data-colour",c)})();`;

export function Gallery({ title, colours, colour }: GalleryProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const active = colours.find((item) => item.handle === colour) ?? colours[0];
  const views = colours[0].images.map((image) => image.view);
  const count = views.length;

  // The active slide follows the scroll position (swipe, trackpad, keyboard focus).
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const width = track.clientWidth;
      if (!width) return;
      const next = Math.min(count - 1, Math.max(0, Math.round(track.scrollLeft / width)));
      setIndex((previous) => (previous === next ? previous : next));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [count]);

  const goTo = useCallback((next: number, smooth = true) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: next * track.clientWidth, behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto" });
    setIndex(next);
  }, []);

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "mouse" || !window.matchMedia(ZOOM_QUERY).matches) return;
    const frame = event.currentTarget;
    const box = frame.getBoundingClientRect();
    const scale = motionScene.product.zoomScale;
    // Keep the point under the cursor in place: translate = (0.5 - p) x size x (scale - 1).
    const x = (0.5 - (event.clientX - box.left) / box.width) * box.width * (scale - 1);
    const y = (0.5 - (event.clientY - box.top) / box.height) * box.height * (scale - 1);
    frame.style.setProperty("--zoom-x", `${x}px`);
    frame.style.setProperty("--zoom-y", `${y}px`);
    frame.setAttribute("data-zoomed", "");
  };

  const onPointerLeave = (event: PointerEvent<HTMLButtonElement>) => {
    const frame = event.currentTarget;
    frame.removeAttribute("data-zoomed");
    frame.style.removeProperty("--zoom-x");
    frame.style.removeProperty("--zoom-y");
  };

  const open = (slide: number) => (event: MouseEvent<HTMLButtonElement>) => {
    openerRef.current = event.currentTarget;
    event.currentTarget.removeAttribute("data-zoomed");
    setLightbox(slide);
  };

  const closeLightbox = useCallback(
    (last: number) => {
      setLightbox(null);
      // Return to the frame the visitor was looking at in the lightbox.
      const opener = trackRef.current?.querySelectorAll<HTMLElement>("[data-frame]")[last];
      if (opener) openerRef.current = opener;
      goTo(last, false);
    },
    [goTo],
  );

  const style = {
    "--zoom-scale-on": motionScene.product.zoomScale,
    "--slide-index": index,
  } as CSSProperties;

  return (
    <>
      <div
        className={styles.gallery}
        role="region"
        aria-label={`${title} images`}
        data-gallery=""
        data-colour={active.handle}
        data-colours={colours.map((item) => item.handle).join(" ")}
        style={style}
        suppressHydrationWarning
      >
        <div className={styles.rail} data-js-only="">
          <span className={styles.railFrame} aria-hidden="true" />
          {views.map((view, slide) => (
            <button
              key={view}
              type="button"
              className={styles.thumb}
              aria-label={`Show the ${VIEW_NAMES[view].toLowerCase()} view`}
              aria-current={slide === index ? "true" : undefined}
              onClick={() => goTo(slide)}
            >
              {colours.map((item) => {
                const image = item.images[slide];
                if (!image) return null;
                return (
                  <Image
                    key={item.handle}
                    className={styles.layer}
                    data-colour-layer={item.handle}
                    src={image.src}
                    alt=""
                    width={image.width}
                    height={image.height}
                    sizes="64px"
                  />
                );
              })}
            </button>
          ))}
        </div>

        <div ref={trackRef} className={styles.track} data-gallery-track="">
          {views.map((view, slide) => (
            <div
              key={view}
              className={styles.slide}
              role="group"
              aria-roledescription="slide"
              aria-label={`${slide + 1} of ${count}`}
            >
              <button
                type="button"
                className={styles.frame}
                data-frame=""
                aria-label={`${active.images[slide]?.alt ?? title}. Open full screen`}
                onClick={open(slide)}
                onPointerMove={onPointerMove}
                onPointerLeave={onPointerLeave}
              >
                <span className={styles.zoom}>
                  {colours.map((item, colourIndex) => {
                    const image = item.images[slide];
                    if (!image) return null;
                    const lead = slide === 0 && colourIndex === 0;
                    return (
                      <Image
                        key={item.handle}
                        className={styles.layer}
                        data-colour-layer={item.handle}
                        src={image.src}
                        alt={item.handle === active.handle ? image.alt : ""}
                        width={image.width}
                        height={image.height}
                        sizes="(min-width: 1280px) 640px, (min-width: 1024px) 50vw, calc(100vw - 40px)"
                        {...(lead ? { preload: true, loading: "eager" as const, fetchPriority: "high" as const } : {})}
                      />
                    );
                  })}
                </span>
              </button>
            </div>
          ))}
        </div>

        <div className={styles.dots} data-js-only="">
          {views.map((view, slide) => (
            <button
              key={view}
              type="button"
              className={styles.dot}
              aria-label={`Show image ${slide + 1} of ${count}`}
              aria-current={slide === index ? "true" : undefined}
              onClick={() => goTo(slide)}
            />
          ))}
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: colourScript }} />

      <Lightbox
        open={lightbox !== null}
        startIndex={lightbox ?? 0}
        title={title}
        colour={active}
        returnFocusRef={openerRef}
        onClose={closeLightbox}
      />
    </>
  );
}
