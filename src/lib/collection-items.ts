/**
 * Server-side: turns catalogue products into the small serialisable items the
 * collection browser filters and sorts (src/lib/collection-filter.ts).
 */
import { products } from "@/data/products";
import { euSizes } from "@/data/sizes";
import type { Product } from "@/types";
import { toCardProduct } from "./card-product";
import { derivePriceRanges, type CollectionItem } from "./collection-filter";

function amount(product: Product): number {
  return Number.parseFloat(product.price.amount);
}

export function toCollectionItem(product: Product): CollectionItem {
  return {
    card: toCardProduct(product),
    price: amount(product),
    colours: product.colours.map((colour) => colour.handle),
    sizes: euSizes.filter((size) => product.variants.some((variant) => variant.size === size && variant.availableForSale)),
    sizesByColour: Object.fromEntries(
      product.colours.map((colour) => [
        colour.handle,
        euSizes.filter((size) =>
          product.variants.some((v) => v.colour === colour.handle && v.size === size && v.availableForSale),
        ),
      ]),
    ),
    isNew: product.tags.includes("New"),
  };
}

/** The three price bands, derived once from the whole catalogue. */
export const cataloguePriceRanges = derivePriceRanges(products.map(amount));
