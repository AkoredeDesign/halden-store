import type { Collection, CollectionHandle } from "@/types";

/**
 * The three collections, in display order. Prices are USD estimates from the brief.
 * imagePosition: measured in the real layouts at 320 to 1440 px so the shoes in
 * each photo clear every edge of the 2:1 phone banner and the 16:9 tile.
 */
export const collections: readonly Collection[] = [
  {
    id: "gid://halden/Collection/court",
    handle: "court",
    title: "Court",
    description: "Low suede court shoes on rubber cupsoles.",
    tintToken: "--color-tile-court",
    imagePosition: { banner: "50% 49%", tile: "50% 50%" },
    imageAlt: "Court collection: a pair of Ashby court shoes in stone suede on pale linen",
    productHandles: ["ashby", "calder", "merrow"],
    priceRange: {
      minVariantPrice: { amount: "119.00", currencyCode: "USD" },
      maxVariantPrice: { amount: "139.00", currencyCode: "USD" },
    },
  },
  {
    id: "gid://halden/Collection/loafer",
    handle: "loafer",
    title: "Loafer",
    description: "Suede loafers, from an unlined moc to a thick platform sole.",
    tintToken: "--color-tile-loafer",
    imagePosition: { banner: "50% 36%", tile: "50% 56%" },
    imageAlt: "Loafer collection: a pair of Ellis penny loafers in sand suede",
    productHandles: ["ellis", "soren", "quay"],
    priceRange: {
      minVariantPrice: { amount: "185.00", currencyCode: "USD" },
      maxVariantPrice: { amount: "215.00", currencyCode: "USD" },
    },
  },
  {
    id: "gid://halden/Collection/cork",
    handle: "cork",
    title: "Cork",
    description: "Suede sandals and clogs on moulded cork footbeds.",
    tintToken: "--color-tile-cork",
    imagePosition: { banner: "50% 32%", tile: "50% 52%" },
    imageAlt: "Cork collection: a pair of Marlo two-strap sandals in sand suede",
    productHandles: ["marlo", "tobin"],
    priceRange: {
      minVariantPrice: { amount: "109.00", currencyCode: "USD" },
      maxVariantPrice: { amount: "119.00", currencyCode: "USD" },
    },
  },
];

export function getCollection(handle: CollectionHandle): Collection {
  const collection = collections.find((item) => item.handle === handle);
  if (!collection) throw new Error(`Unknown collection: ${handle}`);
  return collection;
}
