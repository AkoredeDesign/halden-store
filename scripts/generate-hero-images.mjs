// npm run generate:hero
// Writes the hero shoe in the fixed WebP widths of src/lib/hero-image.ts, from
// public/products/ashby-stone-hero.webp into public/hero/ (Phase 8a). Same
// quality as the image optimiser (75). The results are committed.
import { mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { root } from "./lib/tokens.mjs";

const { HERO_SOURCE, HERO_WIDTHS, heroImageLoader } = await import("@/lib/hero-image");

mkdirSync(path.join(root, "public", "hero"), { recursive: true });
for (const width of HERO_WIDTHS) {
  const file = heroImageLoader({ width });
  const { size } = await sharp(path.join(root, "public", HERO_SOURCE))
    .resize({ width })
    .webp({ quality: 75, effort: 6 })
    .toFile(path.join(root, "public", file));
  console.log(`public${file}  ${(size / 1024).toFixed(1)} kB`);
}
