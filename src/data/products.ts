import type {
  CollectionHandle,
  ColourHandle,
  ColourName,
  EuSize,
  FitValue,
  Money,
  Product,
  ProductHandle,
  ProductImage,
  ProductImageView,
  ProductTag,
  ProductVariant,
} from "@/types";
import { productImageFor } from "./product-images";
import { euSizes } from "./sizes";

/**
 * The Halden catalogue: 3 collections, 8 products, exactly as in the brief's
 * catalogue table. All names are invented. Prices are USD estimates and can be
 * changed freely. Tags are SAMPLE data (see PLACEHOLDERS.md), not sales claims.
 *
 * Stock is SAMPLE data too (PLACEHOLDERS.md): each seed lists its sold-out
 * sizes per colour explicitly (no randomness). 16 of the 126 variants (about
 * one in eight) are sold out. Rules, checked by tests/e2e/data.spec.ts: every
 * colour of every product keeps at least 5 sizes for sale, no product is sold
 * out, and some sizes are sold out in only one colour (Merrow EU 45 in Stone).
 */

const SUEDE_CARE =
  "Brush the suede with a soft suede brush to lift the nap. Treat it with a suede protector before the first wear. If it gets wet, let it dry naturally, away from direct heat.";

interface ProductSeed {
  handle: ProductHandle;
  title: string;
  collection: CollectionHandle;
  price: number;
  colours: readonly ColourName[];
  tagline: string;
  description: string;
  materials: readonly string[];
  /** Short construction facts, from the brief's build text (no new claims). */
  details: readonly string[];
  /** Care for this product's sole, panel or footbed, after the shared suede care. */
  careNote: string | null;
  fitNote: string;
  /** The fit note on the three-point scale: -1 runs small or narrow, 0 true to size, 1 runs large. */
  fit: FitValue;
  tags: readonly ProductTag[];
  completeTheLook: ProductHandle;
  /** Sample stock: sizes not for sale, per colour (omitted colours: all sizes for sale). */
  soldOut?: Partial<Record<ColourName, readonly EuSize[]>>;
}

const seeds: readonly ProductSeed[] = [
  {
    handle: "ashby",
    title: "Ashby",
    collection: "court",
    price: 129,
    colours: ["Stone", "Sand", "Espresso"],
    tagline: "Suede upper on a gum rubber sole.",
    description: "A low court shoe in soft suede on a gum rubber sole. A cream leather tab finishes the heel.",
    materials: ["Suede upper", "Gum rubber sole", "Cream leather heel tab"],
    details: ["Low court shoe", "Gum rubber sole", "Cream leather tab at the heel"],
    careNote: "Wipe the gum sole with a damp cloth.",
    fitNote: "True to size.",
    fit: 0,
    tags: ["New"],
    completeTheLook: "ellis",
    soldOut: { Stone: ["46"], Sand: ["46"], Espresso: ["46"] },
  },
  {
    handle: "calder",
    title: "Calder",
    collection: "court",
    price: 119,
    colours: ["Sand", "Espresso"],
    tagline: "Suede upper on a white rubber sole.",
    description: "A clean court shoe in suede with tonal stitching, set on a white rubber sole.",
    materials: ["Suede upper", "White rubber sole", "Tonal stitching"],
    details: ["Clean court shoe", "Tonal stitching", "White rubber sole"],
    careNote: "Clean the white sole with a damp cloth and mild soap.",
    fitNote: "True to size.",
    fit: 0,
    tags: [],
    completeTheLook: "marlo",
    soldOut: { Sand: ["40"], Espresso: ["40"] },
  },
  {
    handle: "merrow",
    title: "Merrow",
    collection: "court",
    price: 139,
    colours: ["Stone", "Sand"],
    tagline: "Suede with a cream leather side panel.",
    description: "A court shoe in suede with a cream leather panel along the side, on a gum sole.",
    materials: ["Suede upper", "Cream leather side panel", "Gum sole"],
    details: ["Court shoe", "Cream leather panel along the side", "Gum sole"],
    careNote: "Wipe the leather panel with a soft, dry cloth.",
    fitNote: "Size up if between sizes.",
    fit: -1,
    tags: ["Back in stock"],
    completeTheLook: "quay",
    soldOut: { Stone: ["45"] },
  },
  {
    handle: "ellis",
    title: "Ellis",
    collection: "loafer",
    price: 215,
    colours: ["Sand", "Espresso"],
    tagline: "Suede penny loafer with a leather lining.",
    description: "A penny loafer in suede, lined in leather, on a moderately thick sole.",
    materials: ["Suede upper", "Leather lining", "Moderately thick sole"],
    details: ["Penny loafer", "Leather lining", "Moderately thick sole"],
    careNote: null,
    fitNote: "True to size.",
    fit: 0,
    tags: [],
    completeTheLook: "merrow",
    soldOut: { Sand: ["41", "46"], Espresso: ["46"] },
  },
  {
    handle: "soren",
    title: "Soren",
    collection: "loafer",
    price: 185,
    colours: ["Sand", "Stone", "Espresso"],
    tagline: "Unlined suede moc on a flexible sole.",
    description: "An unlined moc loafer in suede, with a soft leather footbed and a flexible sole.",
    materials: ["Unlined suede upper", "Soft leather footbed", "Flexible sole"],
    details: ["Unlined moc loafer", "Soft leather footbed", "Flexible sole"],
    careNote: null,
    fitNote: "Runs slightly large. Size down if between sizes.",
    fit: 1,
    tags: ["New"],
    completeTheLook: "tobin",
    soldOut: { Espresso: ["42"] },
  },
  {
    handle: "quay",
    title: "Quay",
    collection: "loafer",
    price: 199,
    colours: ["Stone", "Espresso"],
    tagline: "Suede loafer on a thick white platform sole.",
    description: "A suede loafer set on a thick white platform sole.",
    materials: ["Suede upper", "Thick white platform sole"],
    details: ["Loafer", "Thick white platform sole"],
    careNote: "Clean the white sole with a damp cloth and mild soap.",
    fitNote: "True to size.",
    fit: 0,
    tags: ["New"],
    completeTheLook: "calder",
    soldOut: { Stone: ["40", "44"], Espresso: ["40"] },
  },
  {
    handle: "marlo",
    title: "Marlo",
    collection: "cork",
    price: 109,
    colours: ["Sand", "Espresso"],
    tagline: "Two-strap suede sandal on a moulded cork footbed.",
    description: "A two-strap sandal in suede, with brass buckles and a moulded cork footbed with a suede-covered top.",
    materials: ["Suede straps", "Brass buckles", "Moulded cork footbed with a suede-covered top"],
    details: ["Two-strap sandal", "Brass buckles", "Moulded cork footbed with a suede-covered top"],
    careNote: "Keep the cork footbed dry and wipe it with a slightly damp cloth.",
    fitNote: "Runs narrow. Size up for wide feet.",
    fit: -1,
    tags: ["New"],
    completeTheLook: "ashby",
    soldOut: { Espresso: ["43"] },
  },
  {
    handle: "tobin",
    title: "Tobin",
    collection: "cork",
    price: 119,
    colours: ["Sand", "Stone"],
    tagline: "Suede buckle clog on a cork footbed.",
    description: "A buckle clog in suede, on a cork footbed with a suede-covered top and a dark rubber outsole.",
    materials: ["Suede upper with buckle", "Cork footbed with a suede-covered top", "Dark rubber outsole"],
    details: ["Buckle clog", "Cork footbed with a suede-covered top", "Dark rubber outsole"],
    careNote: "Keep the cork footbed dry and wipe it with a slightly damp cloth.",
    fitNote: "True to size.",
    fit: 0,
    tags: ["New"],
    completeTheLook: "soren",
    soldOut: { Sand: ["46"], Stone: ["45"] },
  },
];

const VIEWS: readonly ProductImageView[] = ["side", "pair", "detail"];

function money(amount: number): Money {
  return { amount: amount.toFixed(2), currencyCode: "USD" };
}

function colourHandle(name: ColourName): ColourHandle {
  return name.toLowerCase() as ColourHandle;
}

function buildProduct(seed: ProductSeed, index: number): Product {
  const price = money(seed.price);
  const colours = seed.colours.map((name) => ({ name, handle: colourHandle(name) }));

  const variants: ProductVariant[] = colours.flatMap((colour) =>
    euSizes.map((size) => ({
      id: `gid://halden/ProductVariant/${seed.handle}-${colour.handle}-${size}`,
      title: `${colour.name} / EU ${size}`,
      sku: `HLD-${seed.handle.toUpperCase()}-${colour.handle.toUpperCase()}-${size}`,
      colour: colour.handle,
      size,
      selectedOptions: [
        { name: "Color", value: colour.name },
        { name: "Size", value: size },
      ] as const,
      price,
      availableForSale: !seed.soldOut?.[colour.name]?.includes(size),
    })),
  );

  const images: Partial<Record<ColourHandle, Record<ProductImageView, ProductImage>>> = {};
  for (const colour of colours) {
    images[colour.handle] = Object.fromEntries(
      VIEWS.map((view) => [view, productImageFor(seed.handle, seed.title, colour, view)]),
    ) as Record<ProductImageView, ProductImage>;
  }

  return {
    id: `gid://halden/Product/${index + 1}`,
    handle: seed.handle,
    title: seed.title,
    collection: seed.collection,
    price,
    tagline: seed.tagline,
    description: seed.description,
    materials: seed.materials,
    details: seed.details,
    care: seed.careNote ? `${SUEDE_CARE} ${seed.careNote}` : SUEDE_CARE,
    careNote: seed.careNote,
    fitNote: seed.fitNote,
    fit: seed.fit,
    tags: seed.tags,
    options: [
      { name: "Color", values: seed.colours },
      { name: "Size", values: euSizes },
    ],
    colours,
    variants,
    images,
    completeTheLook: seed.completeTheLook,
  };
}

export const products: readonly Product[] = seeds.map(buildProduct);

export function getProduct(handle: ProductHandle): Product {
  const product = products.find((item) => item.handle === handle);
  if (!product) throw new Error(`Unknown product: ${handle}`);
  return product;
}

export function getProductsByCollection(collection: CollectionHandle): readonly Product[] {
  return products.filter((product) => product.collection === collection);
}

/** The first colour listed in the brief is each product's primary colour. */
export function primaryColour(product: Product): ColourHandle {
  return product.colours[0].handle;
}
