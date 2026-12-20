/**
 * Product pages: /products/ashby, /calder, ... (the 8 products), all
 * prerendered. Any other handle gets a real 404 status from src/proxy.ts;
 * notFound() below is the backstop. noindex comes from the root layout and the
 * X-Robots-Tag header; no structured data on purpose (CLAUDE.md, SEO rules).
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProduct } from "@/data/products";
import { isProductHandle, productHandles } from "@/data/handles";
import { allCards, listNames, pairedCard, toProductView } from "@/lib/product-view";
import { ProductView } from "@/components/product-page/ProductView";
import { pageMetadata } from "@/lib/metadata";

export function generateStaticParams() {
  return productHandles.map((handle) => ({ handle }));
}

function find(handle: string) {
  return isProductHandle(handle) ? getProduct(handle) : undefined;
}

export async function generateMetadata({ params }: PageProps<"/products/[handle]">): Promise<Metadata> {
  const product = find((await params).handle);
  if (!product) return {};
  // "Ashby: low court shoe in suede"; the first detail is the kind of shoe.
  return pageMetadata({
    title: `${product.title}: ${product.details[0].toLowerCase()} in suede`,
    description: `${product.description} In ${listNames(product.colours.map((colour) => colour.name.toLowerCase()))}. Concept store, no real orders.`,
    path: `/products/${product.handle}`,
  });
}

export default async function ProductPage({ params }: PageProps<"/products/[handle]">) {
  const product = find((await params).handle);
  if (!product) notFound();
  return <ProductView view={toProductView(product)} paired={pairedCard(product)} cards={allCards()} />;
}
