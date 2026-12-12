import type { Metadata } from "next";
import { CollectionsBento, type BentoTile } from "@/components/home/CollectionsBento";
import { Hero } from "@/components/home/Hero";
import { collections, getProduct, heroChips } from "@/data";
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

export default function Home() {
  return (
    <>
      <Hero
        image={getProductImage(heroProduct.handle, "stone", "hero")}
        imageAlt={`${heroProduct.title} court shoe in Stone suede, three-quarter view`}
        chips={heroChips}
      />
      <CollectionsBento tiles={bentoTiles} />
    </>
  );
}
