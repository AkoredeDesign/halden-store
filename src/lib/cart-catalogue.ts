/**
 * Server-side: the compact catalogue the bag needs (titles, prices, colour
 * names, one side image per colour, sold-out variant ids). Built once in the
 * root layout and handed to the CartProvider, so the browser can check stored
 * lines without receiving the full product data.
 */
import { products } from "@/data/products";
import { getProductImage } from "./images";
import type { CartCatalogue } from "./cart";

export function buildCartCatalogue(): CartCatalogue {
  return products.map((product) => ({
    handle: product.handle,
    title: product.title,
    price: product.price,
    colours: product.colours.map((colour) => {
      const image = getProductImage(product.handle, colour.handle, "side");
      return {
        handle: colour.handle,
        name: colour.name,
        image: { src: image.src, width: image.width, height: image.height },
      };
    }),
    soldOut: product.variants.filter((variant) => !variant.availableForSale).map((variant) => variant.id),
  }));
}
