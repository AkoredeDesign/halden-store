/**
 * /favourites (Phase 6b): the shoes saved with the heart, kept in this
 * browser only (localStorage; nothing is sent anywhere). The list renders in
 * the browser (FavouritesView); the server HTML is the heading, a reserved
 * height and a no-JavaScript note. noindex, as the whole site.
 */
import type { Metadata } from "next";
import { Suspense } from "react";
import { FavouritesFallback, FavouritesView } from "@/components/favourites/FavouritesView";
import { PageIntro } from "@/components/page/PageIntro";
import { collections } from "@/data/collections";
import { products } from "@/data/products";
import { toCardProduct } from "@/lib/card-product";
import pageStyles from "@/components/page/Page.module.css";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Favourites",
    description: "The shoes you saved with the heart at the Halden concept store. Kept in this browser only.",
    path: "/favourites",
  }),
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

const cards = products.map(toCardProduct);
const collectionLinks = collections.map((collection) => ({ handle: collection.handle, title: collection.title }));

export default function FavouritesPage() {
  return (
    <div className={`container ${pageStyles.page}`}>
      <PageIntro title="Favourites">
        <p>Shoes you saved with the heart. They stay in this browser and are not sent anywhere.</p>
      </PageIntro>
      <Suspense fallback={<FavouritesFallback />}>
        <FavouritesView products={cards} collections={collectionLinks} />
      </Suspense>
    </div>
  );
}
