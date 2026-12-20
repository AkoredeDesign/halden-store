import type { Metadata } from "next";
import { CollectionsBento, type BentoTile } from "@/components/home/CollectionsBento";
import { Hero, type HeroCollectionLink } from "@/components/home/Hero";
import { Marquee } from "@/components/home/Marquee";
import { MaterialsStory } from "@/components/home/MaterialsStory";
import { Promises } from "@/components/home/Promises";
import { NewArrivals } from "@/components/home/NewArrivals";
import { collections, getProduct, products, storePromises } from "@/data";
import { toCardProduct } from "@/lib/card-product";
import { formatPrice } from "@/lib/format";
import { getCollectionImage, getMaterialsImage, getProductImage } from "@/lib/images";
import { materialsStory } from "@/data/materials-story";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Halden · Suede shoes in warm neutrals",
  description:
    "Suede court shoes, loafers and cork sandals in warm neutrals. A concept store by Ecom Elevate: no real orders.",
  path: "/",
  fullTitle: true,
});

const heroProduct = getProduct("ashby");

/** Hero, bottom right: the three collections as text links. */
const heroCollections: HeroCollectionLink[] = collections.map((collection) => ({
  href: `/collections/${collection.handle}`,
  label: collection.title,
}));

const bentoTiles: BentoTile[] = collections.map((collection) => ({
  handle: collection.handle,
  title: collection.title,
  description: collection.description,
  priceFrom: formatPrice(collection.priceRange.minVariantPrice),
  tintToken: collection.tintToken,
  image: getCollectionImage(collection.handle),
  imagePosition: collection.imagePosition.tile,
  imageAlt: `${collection.title} collection: suede shoes on a warm surface`,
}));

const MATERIALS = ["Suede", "Cork", "Gum sole", "Leather lining", "Brass buckle"] as const;

/** New arrivals: products tagged New or Back in stock (sample tags), in catalogue order. */
const rowProducts = products
  .filter((product) => product.tags.some((tag) => tag === "New" || tag === "Back in stock"))
  .map(toCardProduct);

/** The pinned materials story (Phase 6b): after New arrivals, before the promises, as in the brief. */
const storyPanels = materialsStory.panels.map((panel) => ({ ...panel, image: getMaterialsImage(panel.id) }));

export default function Home() {
  return (
    <>
      <Hero
        image={getProductImage(heroProduct.handle, "stone", "hero")}
        imageAlt={`${heroProduct.title} court shoe in Stone suede, three-quarter view`}
        collections={heroCollections}
      />
      <CollectionsBento tiles={bentoTiles} />
      <Marquee items={MATERIALS} />
      <NewArrivals title="New arrivals" products={rowProducts} />
      <MaterialsStory eyebrow={materialsStory.eyebrow} title={materialsStory.title} panels={storyPanels} />
      <Promises items={storePromises} />
    </>
  );
}
