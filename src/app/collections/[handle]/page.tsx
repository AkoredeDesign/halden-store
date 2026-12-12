/** TEMPORARY ROUTE (replaced in Phase 2, BUILD-PLAN.md): the collection pages. */
import { notFound } from "next/navigation";
import { ComingSoon, comingSoonMetadata } from "@/components/coming-soon/ComingSoon";
import { collections } from "@/data";

export function generateStaticParams() {
  return collections.map((collection) => ({ handle: collection.handle }));
}

function find(handle: string) {
  return collections.find((collection) => collection.handle === handle);
}

export async function generateMetadata({ params }: PageProps<"/collections/[handle]">) {
  const collection = find((await params).handle);
  if (!collection) return {};
  return comingSoonMetadata(`${collection.title} collection`, collection.description);
}

export default async function CollectionPage({ params }: PageProps<"/collections/[handle]">) {
  const collection = find((await params).handle);
  if (!collection) notFound();
  return (
    <ComingSoon
      name={`The ${collection.title} collection`}
      detail={`${collection.description} The full collection page, with filters and sorting, is next.`}
    />
  );
}
