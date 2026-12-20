/**
 * Catalogue types, shaped like Shopify Storefront products and variants so the
 * data could move onto a real store later (title, handle, options, variants,
 * images, price, tags). Field names follow Shopify where one exists.
 */

export type CurrencyCode = "USD";

export interface Money {
  /** Decimal string, as Shopify returns it, e.g. "129.00". */
  amount: string;
  currencyCode: CurrencyCode;
}

export type CollectionHandle = "court" | "loafer" | "cork";

/** Semantic tile tint token from src/styles/tokens.css. */
export type TileTintToken = "--color-tile-court" | "--color-tile-loafer" | "--color-tile-cork";

/** A collection page: the three collections plus "all" (every product). */
export type CollectionPageHandle = CollectionHandle | "all";

/** Banner tint for a collection page: a collection's tile tint, or the "all" tint. */
export type CollectionPageTintToken = TileTintToken | "--color-tile-all";

/** A CSS object-position, x then y, in percent, e.g. "50% 48%". */
export type ObjectPosition = `${number}% ${number}%`;

/**
 * Where a collection photo is anchored when object-fit: cover crops it, so no
 * shoe touches an edge: `banner` for the collection header (2:1 on phones),
 * `tile` for the home page bento tile (16:9 on wider screens, 4:3 on phones).
 */
export interface CollectionImagePosition {
  banner: ObjectPosition;
  tile: ObjectPosition;
}

export interface Collection {
  id: string;
  handle: CollectionHandle;
  title: string;
  description: string;
  tintToken: TileTintToken;
  /** Crop anchor of the collection photo (src/lib/images.ts getCollectionImage). */
  imagePosition: CollectionImagePosition;
  /** What the collection photo shows. */
  imageAlt: string;
  /** Product handles, in display order. */
  productHandles: readonly ProductHandle[];
  priceRange: { minVariantPrice: Money; maxVariantPrice: Money };
}

/** What a /collections/<handle> page shows. The three collections satisfy it; so does "all". */
export interface CollectionPage {
  handle: CollectionPageHandle;
  title: string;
  description: string;
  tintToken: CollectionPageTintToken;
  imagePosition: CollectionImagePosition;
  /** Product handles, in display ("Featured") order. */
  productHandles: readonly ProductHandle[];
}

export type ProductHandle = "ashby" | "calder" | "merrow" | "ellis" | "soren" | "quay" | "marlo" | "tobin";

export type ColourName = "Stone" | "Sand" | "Espresso";
export type ColourHandle = "stone" | "sand" | "espresso";

/** Views from the image brief. "hero" exists only for the hero shoe. */
export type ImageView = "side" | "pair" | "detail" | "hero";
export type ProductImageView = Exclude<ImageView, "hero">;

/** Sample badge tags. These are sample data, not sales claims. */
export type ProductTag = "New" | "Back in stock" | "Bestseller";

export type EuSize = "40" | "41" | "42" | "43" | "44" | "45" | "46";

export interface ProductImage {
  url: string;
  altText: string;
  width: number;
  height: number;
  colour: ColourHandle;
  view: ImageView;
  /** True while the file is a generated placeholder (see PLACEHOLDERS.md). */
  isPlaceholder: boolean;
}

export type ProductOptionName = "Color" | "Size";

export interface ProductOption {
  name: ProductOptionName;
  values: readonly string[];
}

export interface SelectedOption {
  name: ProductOptionName;
  value: string;
}

export interface ProductVariant {
  id: string;
  /** "Stone / EU 42" */
  title: string;
  sku: string;
  colour: ColourHandle;
  size: EuSize;
  selectedOptions: readonly [SelectedOption, SelectedOption];
  price: Money;
  availableForSale: boolean;
}

export interface Product {
  id: string;
  handle: ProductHandle;
  title: string;
  collection: CollectionHandle;
  price: Money;
  /** One line about the material, shown on cards. */
  tagline: string;
  description: string;
  /** Build facts from the brief's catalogue table. */
  materials: readonly string[];
  /** Short construction facts for the Details list, taken from the build text. */
  details: readonly string[];
  /** Materials and care paragraph. */
  care: string;
  /** The care line for this product's sole, panel or footbed (the shared suede guide is in src/data/care.ts). */
  careNote: string | null;
  fitNote: string;
  /** The fit note on a three-point scale (see FitValue). */
  fit: FitValue;
  tags: readonly ProductTag[];
  options: readonly [ProductOption, ProductOption];
  colours: readonly { name: ColourName; handle: ColourHandle }[];
  variants: readonly ProductVariant[];
  images: Readonly<Partial<Record<ColourHandle, Readonly<Record<ProductImageView, ProductImage>>>>>;
  /** The one "complete the look" pairing, from another collection. */
  completeTheLook: ProductHandle;
}

/**
 * Fit on a three-point scale, matching the fit note: -1 runs small or narrow
 * (size up), 0 true to size, 1 runs large (size down).
 */
export type FitValue = -1 | 0 | 1;

export interface SizeConversion {
  eu: EuSize;
  uk: string;
  us: string;
  /** The longest foot this size fits, in cm (one decimal; approximate, PLACEHOLDERS.md). */
  footCm: number;
}

export interface FitGuide {
  collection: CollectionHandle;
  summary: string;
  notes: readonly { product: ProductHandle; fit: string }[];
}
