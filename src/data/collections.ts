import type { Collection, CollectionHandle } from "@/types";

/** The three collections, in display order. Prices are USD estimates from the brief. */
export const collections: readonly Collection[] = [
  {
    id: "gid://halden/Collection/court",
    handle: "court",
    title: "Court",
    description: "Low suede court shoes on rubber cupsoles.",
    tintToken: "--color-tile-court",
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
