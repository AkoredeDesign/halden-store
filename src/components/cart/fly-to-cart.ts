"use client";
/**
 * Fly-to-cart (feedback layer; MOTION.md "Add to bag"). After a pair is
 * added, a clone of the product image flies along a gentle curve to the
 * header bag button, then the badge bounces and the cart drawer opens.
 *
 * - The pair is already in the bag before anything moves: the animation
 *   never blocks or delays the add.
 * - Transform and opacity only, Web Animations API, slow token (600 ms) with
 *   the ease-out curve. The curve is sampled into keyframes (a quadratic
 *   bezier through motionScene.cart's control point), so the easing runs
 *   over the whole path.
 * - The header may be hidden (it hides on scroll down). It is held in view
 *   for the whole flight (src/lib/cart-ui.ts), and the landing point is its
 *   resting position, so the clone lands where the icon ends up while the
 *   header slides back (no layout change: the header is fixed).
 * - If the bag button cannot be measured, there is no flight: the badge
 *   bounces and the drawer opens.
 * - Reduced motion: no flight; the badge count updates and the drawer fades in.
 */
import { bumpBadge, holdHeader, openCartDrawer } from "@/lib/cart-ui";
import { easing, motionScene, ms } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reveal";
import styles from "./FlyToCart.module.css";

const scene = motionScene.cart;

/** Where the bag button rests (the header's resting top is 0), or null if it cannot be measured. */
function landingRect(): DOMRect | null {
  const target = document.querySelector<HTMLElement>("[data-cart-target]");
  if (!target) return null;
  const rect = target.getBoundingClientRect();
  if (!rect.width || !rect.height || rect.right <= 0 || rect.left >= window.innerWidth) return null;
  const header = target.closest("header");
  const offset = header ? header.getBoundingClientRect().top : 0;
  return new DOMRect(rect.left, rect.top - offset, rect.width, rect.height);
}

function isOnScreen(rect: DOMRect) {
  return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
}

interface Flight {
  /** Image to clone (its current source is used). */
  image: HTMLImageElement | null;
  /** The pressed button: the flight starts here when the image is off screen. */
  button: HTMLElement;
}

/** Runs the flight. Resolves true when it played, false when it was skipped. */
function fly({ image, button }: Flight): Promise<boolean> {
  const to = landingRect();
  const src = image?.currentSrc || image?.src;
  if (!to || !src) return Promise.resolve(false);

  let from = image ? image.getBoundingClientRect() : null;
  if (!from || !isOnScreen(from)) {
    const pressed = button.getBoundingClientRect();
    const size = scene.fallbackSizePx;
    from = new DOMRect(pressed.left + pressed.width / 2 - size / 2, pressed.top + pressed.height / 2 - size / 2, size, size);
  }

  const clone = document.createElement("img");
  clone.src = src;
  clone.alt = "";
  clone.setAttribute("aria-hidden", "true");
  clone.setAttribute("data-cart-flight", "");
  clone.className = styles.clone;
  clone.style.inlineSize = `${from.width}px`;
  clone.style.blockSize = `${from.height}px`;

  const start = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
  const end = { x: to.left + to.width / 2, y: to.top + to.height / 2 };
  const control = {
    x: start.x + (end.x - start.x) * scene.curveXShare,
    y: start.y + (end.y - start.y) * scene.curveYShare,
  };
  const endScale = (to.width * scene.landingShare) / from.width;

  const frames: Keyframe[] = [];
  for (let i = 0; i <= scene.curveSamples; i += 1) {
    const t = i / scene.curveSamples;
    const u = 1 - t;
    const x = u * u * start.x + 2 * u * t * control.x + t * t * end.x;
    const y = u * u * start.y + 2 * u * t * control.y + t * t * end.y;
    const scale = 1 + (endScale - 1) * t;
    const fade = t <= scene.fadeFrom ? 0 : (t - scene.fadeFrom) / (1 - scene.fadeFrom);
    frames.push({
      offset: t,
      transform: `translate3d(${x - (from.width * scale) / 2}px, ${y - (from.height * scale) / 2}px, 0) scale(${scale})`,
      opacity: 1 - (1 - scene.endOpacity) * fade,
    });
  }

  document.body.append(clone);
  const animation = clone.animate(frames, {
    duration: ms("--motion-duration-slow"),
    easing: easing("--motion-ease-out"),
    fill: "forwards",
  });
  return animation.finished.then(
    () => {
      clone.remove();
      return true;
    },
    () => {
      clone.remove();
      return false;
    },
  );
}

/**
 * The feedback after an add to bag: flight (unless reduced motion), badge
 * bounce, drawer. Call it after the line is in the store; never await it
 * before adding.
 */
export async function playAddFeedback(flight: Flight): Promise<void> {
  if (prefersReducedMotion()) {
    openCartDrawer(flight.button);
    return;
  }
  const release = holdHeader();
  try {
    await fly(flight);
  } catch {
    // A failed animation never stops the drawer from opening.
  } finally {
    release();
  }
  bumpBadge();
  openCartDrawer(flight.button);
}
