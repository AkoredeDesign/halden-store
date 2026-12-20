/**
 * The hero shoe is the LCP image, so it does not go through the image
 * optimiser (Phase 8a). There AVIF takes longer than WebP to encode on a cold
 * cache, which makes the first visit later, not earlier, and the format cannot
 * be set per image. Instead the hero is WebP in fixed widths, written by
 * `npm run generate:hero` into public/hero/ and served as plain files. Run that
 * script again whenever public/products/ashby-stone-hero.webp changes.
 */
export const HERO_SOURCE = "/products/ashby-stone-hero.webp";

/** The widths next/image can ask for, up to the source (2000 px); wider requests get the last one. */
export const HERO_WIDTHS = [256, 384, 640, 750, 828, 1080, 1200, 1440, 1920] as const;

export function heroImageLoader({ width }: { width: number }): string {
  const fit = HERO_WIDTHS.find((candidate) => candidate >= width) ?? HERO_WIDTHS[HERO_WIDTHS.length - 1];
  return `/hero/ashby-stone-hero-${fit}.webp`;
}
