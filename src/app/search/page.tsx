/**
 * /search?q= (Phase 6b): the same search as the overlay (src/lib/search.ts),
 * as a grid of product cards. Rendered on the server for every request, so
 * the results are in the HTML and the page works without JavaScript (the
 * form is a plain GET form). `instant = false` lets this one route read
 * searchParams outside a Suspense boundary: streamed results would need
 * script to be shown. noindex, as the whole site.
 */
import type { Metadata } from "next";
import { ProductCard } from "@/components/product/ProductCard";
import { PageIntro } from "@/components/page/PageIntro";
import { PillLink } from "@/components/ui/PillLink";
import { collections } from "@/data/collections";
import { products } from "@/data/products";
import { toCardProduct } from "@/lib/card-product";
import { normaliseQuery, searchProducts } from "@/lib/search";
import { buildSearchIndex } from "@/lib/search-index";
import pageStyles from "@/components/page/Page.module.css";
import styles from "@/components/page/CardGrid.module.css";
import { pageMetadata } from "@/lib/metadata";

export const instant = false;

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Search",
    description: "Search the Halden concept store by name, collection, colour or material.",
    path: "/search",
  }),
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const raw = (await searchParams).q;
  const query = normaliseQuery(Array.isArray(raw) ? raw[0] : raw);
  const results = query ? searchProducts(buildSearchIndex(), query) : [];
  const cards = results.flatMap((item) => products.filter((product) => product.handle === item.handle)).map(toCardProduct);

  return (
    <div className={`container ${pageStyles.page}`}>
      <PageIntro title="Search">
        <p>Search by name, collection, colour or material.</p>
      </PageIntro>

      <form action="/search" method="get" role="search" className={styles.form} data-search-form="">
        <label htmlFor="search-page-input" className={styles.formLabel}>
          Search the shoes
        </label>
        <div className={styles.formRow}>
          <input
            id="search-page-input"
            className={styles.input}
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Name, colour or material"
            autoComplete="off"
            maxLength={80}
          />
          <button type="submit" className={styles.submit}>
            Search
          </button>
        </div>
      </form>

      {query ? (
        <p className={styles.count} data-search-count="">
          {results.length === 0
            ? `No shoes match “${query}”.`
            : `${results.length} ${results.length === 1 ? "shoe matches" : "shoes match"} “${query}”.`}
        </p>
      ) : null}

      <h2 className="visually-hidden">Results</h2>
      {cards.length > 0 ? (
        <ul className={styles.grid} data-search-grid="">
          {cards.map((card) => (
            <li key={card.handle}>
              <ProductCard product={card} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, calc(50vw - 26px)" />
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.empty} data-search-empty="">
          <p className={styles.emptyText}>
            {query
              ? "Try a name, a colour such as sand, or a material such as cork. Or browse a collection."
              : "Type a word above, or browse a collection."}
          </p>
          <ul className={styles.links}>
            {collections.map((collection) => (
              <li key={collection.handle}>
                <PillLink href={`/collections/${collection.handle}`} variant="outline">
                  {collection.title}
                </PillLink>
              </li>
            ))}
            <li>
              <PillLink href="/collections/all">Shop all shoes</PillLink>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
