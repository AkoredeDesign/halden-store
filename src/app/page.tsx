import type { Metadata } from "next";
import { CollectionsBento, type BentoTile } from "@/components/home/CollectionsBento";
import { Hero } from "@/components/home/Hero";
import { Marquee } from "@/components/home/Marquee";
import { Promises } from "@/components/home/Promises";
import { NewArrivals } from "@/components/home/NewArrivals";
import { collections, getProduct, heroChips, products, storePromises } from "@/data";
import { toCardProduct } from "@/lib/card-product";
import { formatPrice } from "@/lib/format";
import { getCollectionImage, getProductImage } from "@/lib/images";

export const metadata: Metadata = {
  title: "Halden · Suede shoes in warm neutrals",
  description:
    "Suede court shoes, loafers and cork sandals in warm neutrals. A concept store by Ecom Elevate: no real orders.",
};

const heroProduct = getProduct("ashby");

const bentoTiles: BentoTile[] = collections.map((collection) => ({
  handle: collection.handle,
  title: collection.title,
  description: collection.description,
  priceFrom: formatPrice(collection.priceRange.minVariantPrice),
  tintToken: collection.tintToken,
  image: getCollectionImage(collection.handle),
  imageAlt: `${collection.title} collection: suede shoes on a warm surface`,
}));

/**
 * New arrivals: products tagged New or Back in stock (sample tags). With fewer
 * than four, the row falls back to the first six products so it still swipes.
 */
const MATERIALS = ["Suede", "Cork", "Gum sole", "Leather lining", "Brass buckle"] as const;

const MIN_ROW = 4;
const FALLBACK_ROW = 6;
const tagged = products.filter((product) => product.tags.some((tag) => tag === "New" || tag === "Back in stock"));
const rowProducts = (tagged.length >= MIN_ROW ? tagged : products.slice(0, FALLBACK_ROW)).map(toCardProduct);

export default function Home() {
  return (
    <>
      <Hero
        image={getProductImage(heroProduct.handle, "stone", "hero")}
        imageAlt={`${heroProduct.title} court shoe in Stone suede, three-quarter view`}
        chips={heroChips}
      />
      <CollectionsBento tiles={bentoTiles} />
      <Marquee items={MATERIALS} />
      <NewArrivals title="New arrivals" products={rowProducts} />
      <Promises items={storePromises} />
    </>
  );
}
