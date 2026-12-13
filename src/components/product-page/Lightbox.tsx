"use client";
/**
 * Full-screen image lightbox (feedback layer). Opens from a gallery frame on
 * tap, click or Enter.
 *
 * - Modal dialog (aria-modal): focus moves to the close button, Tab stays
 *   inside, Escape closes, the page behind cannot scroll, and focus returns to
 *   the gallery frame (src/lib/use-modal.ts).
 * - The image shows at about 2x (motionScene.product.lightboxScale) and is
 *   dragged to pan, kept inside its edges (transform only, no React render
 *   per move). Previous and next buttons, and the arrow keys, change image.
 * - It fades in with the base token; reduced motion: it appears at once.
 * - Rendered into <body> through a portal, only while open.
 */
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "@/components/header/icons";
import { motionScene } from "@/lib/motion";
import type { ViewColour } from "@/lib/product-view";
import { useModal } from "@/lib/use-modal";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";
import styles from "./Lightbox.module.css";

interface LightboxProps {
  open: boolean;
  startIndex: number;
  title: string;
  colour: ViewColour;
  returnFocusRef: RefObject<HTMLElement | null>;
  /** Called with the image index shown last. */
  onClose: (lastIndex: number) => void;
}

export function Lightbox({ open, startIndex, title, colour, returnFocusRef, onClose }: LightboxProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(startIndex);
  const [shownFor, setShownFor] = useState({ open, startIndex });
  // Reset to the frame that opened it each time it opens (no effect needed).
  if (shownFor.open !== open || shownFor.startIndex !== startIndex) {
    setShownFor({ open, startIndex });
    if (open) setIndex(startIndex);
  }

  const close = useCallback(() => onClose(index), [onClose, index]);
  useModal({ open, panelRef, initialFocusRef: closeRef, returnFocusRef, onClose: close });

  const count = colour.images.length;
  const step = useCallback((delta: number) => setIndex((current) => (current + delta + count) % count), [count]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") step(-1);
      else if (event.key === "ArrowRight") step(1);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, step]);

  if (!open || typeof document === "undefined") return null;
  const image = colour.images[index] ?? colour.images[0];

  return createPortal(
    <div
      ref={panelRef}
      className={styles.lightbox}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} in ${colour.name}, full screen`}
      data-lightbox=""
    >
      <div className={styles.bar}>
        <p className={styles.counter} aria-live="polite">
          {index + 1} of {count}
        </p>
        <button ref={closeRef} type="button" className={styles.button} onClick={close}>
          <CloseIcon />
          <span className="visually-hidden">Close full screen</span>
        </button>
      </div>

      <PanStage key={`${colour.handle}-${index}`} src={image.src} alt={image.alt} width={image.width} height={image.height} />

      {count > 1 ? (
        <div className={styles.nav}>
          <button type="button" className={styles.button} onClick={() => step(-1)}>
            <ChevronLeftIcon />
            <span className="visually-hidden">Previous image</span>
          </button>
          <button type="button" className={styles.button} onClick={() => step(1)}>
            <ChevronRightIcon />
            <span className="visually-hidden">Next image</span>
          </button>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}

interface PanStageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
}

/** The zoomed image, dragged to pan within its edges. Remounted per image, so each starts centred. */
function PanStage({ src, alt, width, height }: PanStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const offset = useRef({ x: 0, y: 0 });
  const drag = useRef<{ id: number; x: number; y: number; from: { x: number; y: number } } | null>(null);
  const scale = motionScene.product.lightboxScale;

  const apply = (x: number, y: number) => {
    const stage = stageRef.current;
    const box = imageRef.current;
    if (!stage || !box) return;
    // How far the scaled image reaches past the stage on each side.
    const maxX = Math.max(0, (box.offsetWidth * scale - stage.clientWidth) / 2);
    const maxY = Math.max(0, (box.offsetHeight * scale - stage.clientHeight) / 2);
    offset.current = { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) };
    box.style.transform = `translate3d(${offset.current.x}px, ${offset.current.y}px, 0) scale(${scale})`;
  };

  useEffect(() => {
    apply(0, 0);
    const onResize = () => apply(offset.current.x, offset.current.y);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- apply reads refs only
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, from: { ...offset.current } };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    apply(start.from.x + event.clientX - start.x, start.from.y + event.clientY - start.y);
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === event.pointerId) drag.current = null;
  };

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      data-pan-stage=""
    >
      <div ref={imageRef} className={styles.image} data-pan-image="">
        <Image src={src} alt={alt} width={width} height={height} sizes="200vw" draggable={false} />
      </div>
    </div>
  );
}
