/** TEMPORARY ROUTE (replaced in Phase 3, BUILD-PLAN.md): the product pages. */
import { notFound } from "next/navigation";
import { ComingSoon, comingSoonMetadata } from "@/components/coming-soon/ComingSoon";
import { products } from "@/data";

export function generateStaticParams() {
  return products.map((product) => ({ handle: product.handle }));
}

function find(handle: string) {
  return products.find((product) => product.handle === handle);
}

export async function generateMetadata({ params }: PageProps<"/products/[handle]">) {
  const product = find((await params).handle);
  if (!product) return {};
  return comingSoonMetadata(product.title, product.description);
}

export default async function ProductPage({ params }: PageProps<"/products/[handle]">) {
  const product = find((await params).handle);
  if (!product) notFound();
  return (
    <ComingSoon
      name={product.title}
      detail={`${product.description} The product page, with the gallery, size picker and fit notes, comes in a later phase.`}
    />
  );
}
