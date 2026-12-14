"use client";
/**
 * An image in a rounded frame that drifts gently against the scroll
 * (structural layer; src/lib/scroll-scene.ts). The frame keeps its own box
 * (aspect ratio from CSS), so the drift never shifts layout. The image is
 * never faded; it only moves. Reduced motion and no JavaScript: it stays still.
 */
import Image from "next/image";
import type { CSSProperties } from "react";
import type { ResolvedImage } from "@/lib/images";
import { motionScene } from "@/lib/motion";
import { useParallax } from "@/lib/scroll-scene";
import styles from "./ParallaxImage.module.css";

interface ParallaxImageProps {
  image: ResolvedImage;
  alt: string;
  sizes: string;
  className?: string;
  /** Slot name for tests and the image brief, e.g. "about-intro". */
  slot: string;
  /** In the first screen: load at once with high priority (never faded, rule 4). */
  eager?: boolean;
}

export function ParallaxImage({ image, alt, sizes, className, slot, eager = false }: ParallaxImageProps) {
  const ref = useParallax<HTMLDivElement>();
  const style = { "--drift": `${motionScene.content.imageDriftDesktopPx}px` } as CSSProperties;
  return (
    <div className={[styles.frame, className].filter(Boolean).join(" ")} style={style} data-image-slot={slot}>
      <div ref={ref} className={styles.drift}>
        <Image
          className={styles.image}
          src={image.src}
          alt={alt}
          width={image.width}
          height={image.height}
          sizes={sizes}
          {...(eager ? { preload: true, loading: "eager" as const, fetchPriority: "high" as const } : {})}
        />
      </div>
    </div>
  );
}
