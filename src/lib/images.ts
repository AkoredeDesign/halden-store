/**
 * Image lookup. Real files win; placeholders fill the gaps.
 *
 * Drop a real file into public/products/<handle>-<colour>-<view>.<ext>
 * (or public/collections/<handle>.<ext>, public/materials/<name>.<ext>) and it
 * is used on the next `npm run dev` or `npm run build`, with no code change:
 * both run scripts/scan-images.mjs first, which refreshes the file list in
 * src/data/generated/image-files.ts. Formats are preferred in this order:
 * avif, webp, png, jpg, jpeg.
 */
import { availableImageFiles } from "@/data/generated/image-files";
import type { CollectionPageHandle, ColourHandle, ImageView, ProductHandle } from "@/types";

/** Product views and placeholders are 4:5 portrait (image brief). */
export const IMAGE_ASPECT = { width: 4, height: 5 } as const;

/**
 * Declared sizes, matching what `npm run images:prepare` writes. Frames set
 * their own aspect ratio and crop with object-fit, so these only tell
 * next/image (and the lightbox) the file's real shape.
 */
export const IMAGE_SIZE = {
  /** Product side, pair, detail and the hero cut-out. */
  product: { width: 2000, height: 2500 },
  /** Collection tiles and banners. */
  collection: { width: 2000, height: 2000 },
  /** Materials: suede and stitching close-ups. */
  materials: { width: 2000, height: 2500 },
  /** Materials: sole cross-section. */
  sole: { width: 3000, height: 2000 },
  /** Every SVG placeholder is 4:5 (800 x 1000 viewBox), whatever it stands in for. */
  placeholder: { width: 2000, height: 2500 },
} as const;

interface ImageSize {
  readonly width: number;
  readonly height: number;
}

export const IMAGE_EXTENSIONS = ["avif", "webp", "png", "jpg", "jpeg"] as const;

export type MaterialsImage = "suede" | "stitching" | "sole";

export interface ResolvedImage {
  src: string;
  width: number;
  height: number;
  isPlaceholder: boolean;
}

const available = new Set(availableImageFiles);

/** Finds public/<base>.<ext> in the scanned file list, best format first. */
export function findPublicImage(base: string): string | undefined {
  for (const ext of IMAGE_EXTENSIONS) {
    const candidate = `${base}.${ext}`;
    if (available.has(candidate)) return `/${candidate}`;
  }
  return undefined;
}

/** A real file gets its real size; a placeholder keeps the 4:5 placeholder size. */
function resolve(realBase: string, placeholderName: string, size: ImageSize): ResolvedImage {
  const real = findPublicImage(realBase);
  const { width, height } = real ? size : IMAGE_SIZE.placeholder;
  return {
    src: real ?? `/placeholders/${placeholderName}.svg`,
    width,
    height,
    isPlaceholder: real === undefined,
  };
}

/** File base name from the image brief: product-colour-view, e.g. "ashby-stone-side". */
export function productImageName(handle: ProductHandle, colour: ColourHandle, view: ImageView): string {
  return `${handle}-${colour}-${view}`;
}

export function getProductImage(handle: ProductHandle, colour: ColourHandle, view: ImageView): ResolvedImage {
  const name = productImageName(handle, colour, view);
  return resolve(`products/${name}`, name, IMAGE_SIZE.product);
}

export function getCollectionImage(handle: CollectionPageHandle): ResolvedImage {
  return resolve(`collections/${handle}`, `collection-${handle}`, IMAGE_SIZE.collection);
}

export function getMaterialsImage(name: MaterialsImage): ResolvedImage {
  return resolve(`materials/${name}`, `materials-${name}`, name === "sole" ? IMAGE_SIZE.sole : IMAGE_SIZE.materials);
}
