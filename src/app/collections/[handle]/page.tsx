/**
 * Collection pages: /collections/court, /loafer, /cork and /all (every product).
 * All four are prerendered. Any other handle gets a real 404 status from
 * src/proxy.ts; notFound() below is the backstop.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProduct } from "@/data";
import { findCollectionPage } from "@/data/collection-pages";
import { collectionPageHandles } from "@/data/handles";
import { euSizes } from "@/data/sizes";
import { filterOptionsFor } from "@/lib/collection-filter";
import { cataloguePriceRanges, toCollectionItem } from "@/lib/collection-items";
import { getCollectionImage } from "@/lib/images";
import { CollectionBrowser } from "@/components/collection/CollectionBrowser";
import { CollectionHeader } from "@/components/collection/CollectionHeader";
import type { CollectionPageHandle } from "@/types";
import styles from "./page.module.css";
import { pageMetadata } from "@/lib/metadata";

export function generateStaticParams() {
  return collectionPageHandles.map((handle) => ({ handle }));
}

/** The collection names alone ("Court", "Cork") say little in a shared link. */
const META_TITLE: Record<CollectionPageHandle, string> = {
  court: "Court: suede court shoes",
  loafer: "Loafer: suede loafers",
  cork: "Cork: suede sandals and clogs",
  all: "All shoes: suede court shoes, loafers and cork sandals",
};

export async function generateMetadata({ params }: PageProps<"/collections/[handle]">): Promise<Metadata> {
  const page = findCollectionPage((await params).handle);
  if (!page) return {};
  return pageMetadata({
    title: META_TITLE[page.handle],
    description: `${page.description} Sizes EU ${euSizes[0]} to ${euSizes[euSizes.length - 1]}. Concept store, no real orders.`,
    path: `/collections/${page.handle}`,
  });
}

export default async function CollectionPage({ params }: PageProps<"/collections/[handle]">) {
  const page = findCollectionPage((await params).handle);
  if (!page) notFound();
  const items = page.productHandles.map((handle) => toCollectionItem(getProduct(handle)));
  const options = filterOptionsFor(items, cataloguePriceRanges, euSizes);

  return (
    <div className={styles.page}>
      <div className="container">
        <CollectionHeader
          title={page.title}
          description={page.description}
          count={items.length}
          tintToken={page.tintToken}
          image={getCollectionImage(page.handle)}
          imagePosition={page.imagePosition.banner}
        />
        <CollectionBrowser items={items} options={options} />
      </div>
    </div>
  );
}
