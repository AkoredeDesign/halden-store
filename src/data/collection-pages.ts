import type { CollectionPage, CollectionPageHandle } from "@/types";
import { collections } from "./collections";
import { products } from "./products";

/** /collections/all: every product, in catalogue order. */
export const allCollectionPage: CollectionPage = {
  handle: "all",
  title: "All shoes",
  description: "Court shoes, loafers and cork sandals, all in suede.",
  tintToken: "--color-tile-all",
  imagePosition: { banner: "50% 50%", tile: "50% 50%" },
  productHandles: products.map((product) => product.handle),
};

/** Every collection page, in the order of generateStaticParams. */
export const collectionPages: readonly CollectionPage[] = [...collections, allCollectionPage];

export function findCollectionPage(handle: string): CollectionPage | undefined {
  return collectionPages.find((page) => page.handle === handle);
}

export function getCollectionPage(handle: CollectionPageHandle): CollectionPage {
  const page = findCollectionPage(handle);
  if (!page) throw new Error(`Unknown collection page: ${handle}`);
  return page;
}
