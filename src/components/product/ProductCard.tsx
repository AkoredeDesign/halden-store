"use client";
/**
 * Product card (DESIGN.md, Components): studio shot on a tinted tile, small
 * pill tag, name, one-line material, a small star rating with the sample
 * review count (Phase 5, owner's request; read as "Rated 4.6 out of 5 from 11
 * sample reviews"), price, colour dots, size range, and a favourite heart.
 * Every card has the rating line, server-rendered, so no card changes height.
 *
 * Motion (feedback layer, CSS only, no GSAP, so collection pages can reuse it):
 * - colour dots swap the image with a 320 ms crossfade (--motion-duration-base);
 * - hover or tap lifts the card 6 px (--motion-distance-lift);
 * - desktop with a fine pointer only: the image tilts toward the pointer;
 * - reduced motion: no lift, no tilt; the swap is instant.
 *
 * The card is a normal link (the name's link stretches over the card); the
 * heart and the colour dots sit above it as their own buttons.
 */
import Image from "next/image";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { useRef, useState, type PointerEvent } from "react";
import type { CardProduct } from "@/lib/card-product";
import type { ColourHandle } from "@/types";
import { toggleFavourite, useIsFavourite } from "@/lib/favourites-store";
import { motionMedia, motionScene } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reveal";
import { StarRating } from "@/components/reviews/Stars";
import styles from "./ProductCard.module.css";

interface ProductCardProps {
  product: CardProduct;
  /** Image sizes hint for next/image. */
  sizes?: string;
  /**
   * Colour to show instead of the primary one (Phase 2: the active colour
   * filter). When it changes, the card follows it; a dot tap still overrides.
   */
  preferredColour?: ColourHandle;
}

export function ProductCard({
  product,
  sizes = "(min-width: 1024px) 25vw, (min-width: 768px) 40vw, 72vw",
  preferredColour,
}: ProductCardProps) {
  const base =
    preferredColour && product.colours.some((item) => item.handle === preferredColour)
      ? preferredColour
      : product.primaryColour;
  // The tapped colour is kept per base colour: a new base (filter change) resets it, with no effect needed.
  const [choice, setChoice] = useState({ base, colour: base });
  const colour = choice.base === base ? choice.colour : base;
  const favourite = useIsFavourite(product.handle);
  const tiltRef = useRef<HTMLDivElement>(null);
  const active = product.colours.find((item) => item.handle === colour) ?? product.colours[0];

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const tilt = tiltRef.current;
    if (!tilt || event.pointerType !== "mouse") return;
    if (!window.matchMedia(motionMedia.desktopPointer).matches || prefersReducedMotion()) return;
    const box = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - box.left) / box.width) * 2 - 1;
    const ny = ((event.clientY - box.top) / box.height) * 2 - 1;
    tilt.style.setProperty("--tilt-y", `${nx * motionScene.card.tiltDeg}deg`);
    tilt.style.setProperty("--tilt-x", `${-ny * motionScene.card.tiltDeg}deg`);
  };
  const onPointerLeave = () => {
    tiltRef.current?.style.removeProperty("--tilt-x");
    tiltRef.current?.style.removeProperty("--tilt-y");
  };

  const href = `/products/${product.handle}`;

  return (
    <article className={styles.card} aria-labelledby={`card-${product.handle}`}>
      <div className={styles.media} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
        <div ref={tiltRef} className={styles.tilt}>
          {product.colours.map((item) => (
            <Image
              key={item.handle}
              className={styles.image}
              src={item.image.src}
              alt={item.handle === active.handle ? item.image.alt : ""}
              aria-hidden={item.handle === active.handle ? undefined : true}
              width={item.image.width}
              height={item.image.height}
              sizes={sizes}
              data-active={item.handle === active.handle}
            />
          ))}
        </div>
        {product.tag ? <span className={styles.tag}>{product.tag}</span> : null}
        <button
          type="button"
          className={styles.heart}
          aria-pressed={favourite}
          aria-label={`Save ${product.title} to favourites`}
          onClick={() => toggleFavourite(product.handle)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path
              d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
              fill={favourite ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className={styles.body}>
        <h3 id={`card-${product.handle}`} className={styles.name}>
          <Link href={href} className={styles.link}>
            {product.title}
          </Link>
        </h3>
        <p className={styles.material}>{product.tagline}</p>
        <p className={styles.rating} data-card-rating="">
          <StarRating summary={product.rating} />
        </p>
        <p className={styles.price}>{product.price}</p>
        <div className={styles.meta}>
          <div className={styles.dots} role="group" aria-label={`${product.title} colours`}>
            {product.colours.map((item) => (
              <button
                key={item.handle}
                type="button"
                className={styles.dot}
                data-swatch={item.handle}
                aria-pressed={item.handle === active.handle}
                aria-label={item.name}
                onClick={() => setChoice({ base, colour: item.handle })}
              />
            ))}
          </div>
          <p className={styles.sizes}>{product.sizeRange}</p>
        </div>
      </div>
    </article>
  );
}
