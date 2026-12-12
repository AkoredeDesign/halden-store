/**
 * Collection pages: /collections/court, /loafer, /cork and /all (every product).
 * All four are prerendered. Any other handle gets a real 404 status from
 * src/proxy.ts; notFound() below is the backstop.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { products } from "@/data";
import { findCollectionPage } from "@/data/collection-pages";
import { collectionPageHandles } from "@/data/handles";
import { toCardProduct } from "@/lib/card-product";
import { getCollectionImage } from "@/lib/images";
import { CollectionHeader } from "@/components/collection/CollectionHeader";
import { ProductCard } from "@/components/product/ProductCard";
import styles from "./page.module.css";

export function generateStaticParams() {
  return collectionPageHandles.map((handle) => ({ handle }));
}

export async function generateMetadata({ params }: PageProps<"/collections/[handle]">): Promise<Metadata> {
  const page = findCollectionPage((await params).handle);
  if (!page) return {};
  return { title: `${page.title} | Halden`, description: page.description };
}

export default async function CollectionPage({ params }: PageProps<"/collections/[handle]">) {
  const page = findCollectionPage((await params).handle);
  if (!page) notFound();
  const items = page.productHandles.map((handle) => toCardProduct(products.find((product) => product.handle === handle)!));

  return (
    <div className={styles.page}>
      <div className="container">
        <CollectionHeader
          title={page.title}
          description={page.description}
          count={items.length}
          tintToken={page.tintToken}
          image={getCollectionImage(page.handle)}
        />
        <ul className={styles.grid}>
          {items.map((product) => (
            <li key={product.handle}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
