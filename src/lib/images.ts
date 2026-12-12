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

/** Every image is 4:5 portrait (image brief). Real files are 1600 px tall or more. */
export const IMAGE_ASPECT = { width: 4, height: 5 } as const;
export const IMAGE_SIZE = { width: 1600, height: 2000 } as const;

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

function resolve(realBase: string, placeholderName: string): ResolvedImage {
  const real = findPublicImage(realBase);
  return {
    src: real ?? `/placeholders/${placeholderName}.svg`,
    width: IMAGE_SIZE.width,
    height: IMAGE_SIZE.height,
    isPlaceholder: real === undefined,
  };
}

/** File base name from the image brief: product-colour-view, e.g. "ashby-stone-side". */
export function productImageName(handle: ProductHandle, colour: ColourHandle, view: ImageView): string {
  return `${handle}-${colour}-${view}`;
}

export function getProductImage(handle: ProductHandle, colour: ColourHandle, view: ImageView): ResolvedImage {
  const name = productImageName(handle, colour, view);
  return resolve(`products/${name}`, name);
}

export function getCollectionImage(handle: CollectionPageHandle): ResolvedImage {
  return resolve(`collections/${handle}`, `collection-${handle}`);
}

export function getMaterialsImage(name: MaterialsImage): ResolvedImage {
  return resolve(`materials/${name}`, `materials-${name}`);
}
