/**
 * Server-side: the serialisable slice of a Product that the product page
 * needs (src/components/product-page). Built on the server, so the catalogue
 * itself is never sent to the browser; only this product, its pairing and the
 * small card list for "Recently viewed".
 */
import { getCollection } from "@/data/collections";
import { getProduct, products } from "@/data/products";
import { getReviews } from "@/data/reviews";
import { euSizes, fitGuides, sizeChart } from "@/data/sizes";
import { FREE_SIZE_EXCHANGE, RETURN_WINDOW_DAYS, storePolicies } from "@/data/store";
import type {
  CollectionHandle,
  ColourHandle,
  ColourName,
  EuSize,
  FitValue,
  Money,
  Product,
  ProductHandle,
  ProductImageView,
  Review,
  SizeConversion,
} from "@/types";
import { toCardProduct, type CardProduct } from "./card-product";
import { formatPrice } from "./format";

export const GALLERY_VIEWS: readonly ProductImageView[] = ["side", "pair", "detail"];

export const VIEW_NAMES: Record<ProductImageView, string> = {
  side: "Side",
  pair: "Pair",
  detail: "Detail",
};

export interface ViewImage {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface ViewColour {
  handle: ColourHandle;
  name: ColourName;
  /** Up to three views, in gallery order (side, pair, detail). */
  images: readonly (ViewImage & { view: ProductImageView })[];
}

export interface ViewVariant {
  id: string;
  colour: ColourHandle;
  size: EuSize;
  available: boolean;
}

export interface ProductView {
  handle: ProductHandle;
  title: string;
  collection: { handle: CollectionHandle; title: string };
  price: string;
  priceMoney: Money;
  tagline: string;
  description: string;
  details: readonly string[];
  materials: readonly string[];
  careNote: string | null;
  fitNote: string;
  fit: FitValue;
  colours: readonly ViewColour[];
  sizes: readonly EuSize[];
  variants: readonly ViewVariant[];
  sizeChart: readonly SizeConversion[];
  fitGuide: { summary: string; notes: readonly { handle: ProductHandle; title: string; fit: string }[] };
  shipping: readonly string[];
  /** This product's sample reviews (Phase 5); the summary is computed from them by src/lib/reviews.ts. */
  reviews: readonly Review[];
}

/** "Stone, Sand and Espresso" */
export function listNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function toProductView(product: Product): ProductView {
  const collection = getCollection(product.collection);
  const fitGuide = fitGuides.find((guide) => guide.collection === product.collection);
  if (!fitGuide) throw new Error(`No fit guide for ${product.collection}`);
  return {
    handle: product.handle,
    title: product.title,
    collection: { handle: collection.handle, title: collection.title },
    price: formatPrice(product.price),
    priceMoney: product.price,
    tagline: product.tagline,
    description: product.description,
    details: product.details,
    materials: product.materials,
    careNote: product.careNote,
    fitNote: product.fitNote,
    fit: product.fit,
    colours: product.colours.map((colour) => {
      const set = product.images[colour.handle];
      return {
        handle: colour.handle,
        name: colour.name,
        images: GALLERY_VIEWS.flatMap((view) => {
          const image = set?.[view];
          return image ? [{ view, src: image.url, width: image.width, height: image.height, alt: image.altText }] : [];
        }),
      };
    }),
    sizes: euSizes,
    variants: product.variants.map((variant) => ({
      id: variant.id,
      colour: variant.colour,
      size: variant.size,
      available: variant.availableForSale,
    })),
    sizeChart,
    fitGuide: {
      summary: fitGuide.summary,
      notes: fitGuide.notes.map((note) => ({ handle: note.product, title: getProduct(note.product).title, fit: note.fit })),
    },
    shipping: [
      storePolicies.shipping,
      `${RETURN_WINDOW_DAYS}-day returns: send unworn pairs back within ${RETURN_WINDOW_DAYS} days.`,
      ...(FREE_SIZE_EXCHANGE ? ["Free size exchange: swap for another size at no cost."] : []),
    ],
    reviews: getReviews(product.handle),
  };
}

/** The "complete the look" pairing as a card. */
export function pairedCard(product: Product): CardProduct {
  return toCardProduct(getProduct(product.completeTheLook));
}

/** Every product as a card, for "Recently viewed" (filtered in the browser). */
export function allCards(): readonly CardProduct[] {
  return products.map(toCardProduct);
}
