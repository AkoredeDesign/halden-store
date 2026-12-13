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
import { toProductView } from "@/lib/product-view";

export function generateStaticParams() {
  return productHandles.map((handle) => ({ handle }));
}

function find(handle: string) {
  return isProductHandle(handle) ? getProduct(handle) : undefined;
}

export async function generateMetadata({ params }: PageProps<"/products/[handle]">): Promise<Metadata> {
  const product = find((await params).handle);
  if (!product) return {};
  return { title: `${product.title} | Halden`, description: product.description };
}

export default async function ProductPage({ params }: PageProps<"/products/[handle]">) {
  const product = find((await params).handle);
  if (!product) notFound();
  const view = toProductView(product);
  return (
    <div className="container">
      <h1>{view.title}</h1>
      <p>{view.price}</p>
      <p>{view.description}</p>
    </div>
  );
}
