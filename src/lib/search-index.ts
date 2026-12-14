/**
 * Server-side: the search index (src/lib/search.ts), built from the product
 * data only. Served as static JSON for the search overlay
 * (src/app/search-index.json/route.ts), and used directly by the /search
 * page, so both search the same fields.
 */
import { collections } from "@/data/collections";
import { primaryColour, products } from "@/data/products";
import { getReviews } from "@/data/reviews";
import { formatPrice } from "./format";
import { ratingSummary } from "./reviews";
import type { SearchItem } from "./search";

export function buildSearchIndex(): SearchItem[] {
  return products.map((product) => {
    const collection = collections.find((item) => item.handle === product.collection)!;
    const primary = primaryColour(product);
    const image = product.images[primary]!.side;
    return {
      handle: product.handle,
      title: product.title,
      collection: collection.title,
      collectionHandle: collection.handle,
      colours: product.colours.map((colour) => colour.name),
      materials: product.materials,
      tagline: product.tagline,
      description: product.description,
      price: formatPrice(product.price),
      rating: ratingSummary(getReviews(product.handle)),
      image: { src: image.url, width: image.width, height: image.height, alt: image.altText },
      href: `/products/${product.handle}`,
    };
  });
}
