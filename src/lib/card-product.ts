/**
 * The serialisable slice of a Product that a ProductCard needs. Built on the
 * server (no catalogue code is sent to the browser for the card).
 */
import { primaryColour } from "@/data/products";
import { getReviews } from "@/data/reviews";
import type { ColourHandle, ColourName, Product, ProductHandle, ProductTag } from "@/types";
import { formatPrice } from "./format";
import { ratingSummary, type RatingSummary } from "./reviews";

export interface CardColour {
  handle: ColourHandle;
  name: ColourName;
  image: { src: string; width: number; height: number; alt: string };
}

export interface CardProduct {
  handle: ProductHandle;
  title: string;
  tagline: string;
  price: string;
  tag: ProductTag | null;
  /** "EU 40–46" */
  sizeRange: string;
  colours: readonly CardColour[];
  primaryColour: ColourHandle;
  /** Average and count of the sample reviews (Phase 5), computed from the data. */
  rating: RatingSummary;
}

export function toCardProduct(product: Product): CardProduct {
  const sizes = product.options[1].values;
  return {
    handle: product.handle,
    title: product.title,
    tagline: product.tagline,
    price: formatPrice(product.price),
    tag: product.tags[0] ?? null,
    sizeRange: `EU ${sizes[0]}–${sizes[sizes.length - 1]}`,
    colours: product.colours.map((colour) => {
      const image = product.images[colour.handle]!.side;
      return {
        handle: colour.handle,
        name: colour.name,
        image: { src: image.url, width: image.width, height: image.height, alt: image.altText },
      };
    }),
    primaryColour: primaryColour(product),
    rating: ratingSummary(getReviews(product.handle)),
  };
}
