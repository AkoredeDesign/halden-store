# Placeholders

What is not final yet. Remove an entry when the real thing lands.

## Product images: all placeholders

- Every product, collection and materials image is a generated SVG in `public/placeholders/` (tinted tile, soft shoe silhouette, product name). Regenerate with `npm run generate:placeholders`.
- Real images drop in with no code change: save them as `public/products/<handle>-<colour>-<view>.<ext>` (views: `side`, `pair`, `detail`, and `ashby-stone-hero` for the hero cut-out), `public/collections/<court|loafer|cork>.<ext>`, `public/materials/<suede|stitching|sole>.<ext>`. Formats: avif, webp, png, jpg. The file list refreshes on `npm run dev` and `npm run build`.
- `npm run check:images` shows which Batch 1 (12) and Batch 2 (39) images exist and which are missing.
- Real images are assumed to be 4:5 at 1600 x 2000 for layout until Phase 7 sets exact sizes.
- Detail close-ups are planned per product (primary colour) in the brief. Phase 3 shows a detail view per colour (`<handle>-<colour>-detail`), so each colour needs its own detail file; until then each shows its own placeholder.

## Sample tags

- Tags in `src/data/products.ts` are sample data, not sales claims: Ashby, Soren, Quay, Marlo and Tobin "New"; Merrow "Back in stock"; Ellis "Bestseller"; Calder no tag (set 2026-12-12).

## Sample stock

- Stock is sample data, not real inventory (set 2026-12-12). Each product seed in `src/data/products.ts` lists its sold-out sizes per colour (`soldOut`), written out explicitly, never random: 16 of the 126 variants (about one in eight). Ashby EU 46 (all colours); Calder EU 40 (both colours); Merrow EU 45 in Stone only; Ellis EU 41 in Sand and EU 46 (both colours); Soren EU 42 in Espresso; Quay EU 40 (both colours) and EU 44 in Stone; Marlo EU 43 in Espresso; Tobin EU 46 in Sand and EU 45 in Stone.
- Rules (checked by `tests/e2e/data.spec.ts`): every colour of every product keeps at least 5 sizes for sale, no product is sold out, and some sizes are sold out in only one colour.
- The size filter matches a product when at least one variant in that size is for sale, in a selected colour if a colour filter is on. Cards still show the full run offered ("EU 40–46"); the product page shows sold-out sizes as disabled and struck through (Phase 3).

## Size conversion

- The EU to UK and US table in `src/data/sizes.ts` is a common men's conversion, not measured on a real last. Confirm before any real production.

## Concept notices

- Shown in the footer on every page and in the phone menu: "Concept store by Ecom Elevate. No real orders." (`CONCEPT_NOTICE` in `src/data/store.ts`). Also on the last checkout step (Phase 4, same constant). Every reviews section carries "Sample reviews, concept store" under its heading (`SAMPLE_REVIEWS_LABEL` in `src/lib/reviews.ts`, Phase 5).
- The holding page is gone; `/` is the Phase 1 home page.

## Temporary routes

- None since Phase 6a: `/about` and `/size-guide` are real pages, and the "being built" component is deleted. The footer’s "Fit notes" link goes to `/size-guide#fit-notes`, which exists.

## Home page (Phase 1)

- Every image on the home page is a placeholder: the hero shoe (`ashby-stone-hero`), the three collection tiles and the card images. Alt texts describe the intended photos (for example "Court collection: suede shoes on a warm surface").
- The New arrivals row shows the products with the sample tags New or Back in stock, in catalogue order: Ashby, Merrow, Soren, Quay, Marlo, Tobin (6 cards). Changing a tag in `src/data/products.ts` changes the row.
- "Shop all" in New arrivals, the desktop nav, the phone menu and the footer links to `/collections/all` (Phase 2).
- The newsletter form validates and thanks inline, but nothing is sent or stored. A real list needs a provider and a privacy notice.
- Favourites are saved in the browser (`halden:favourites`) but there is no favourites page yet (Phase 6). The bag badge reads `halden:cart` (real since Phase 4).
- Copy written for Phase 1 (hero, section intros, promises, newsletter, "being built" pages) is first draft in the brief's voice.

## Collection pages (Phase 2)

- The collection banner images are placeholders (`collection-court`, `-loafer`, `-cork`). `/collections/all` uses `collection-all`, which is not in the brief's image batches; a real `public/collections/all.<ext>` is optional and is used automatically if added.
- Collection copy ("All shoes", the descriptions, the empty-state lines) is first draft in the brief's voice.
- Price bands come from the sample prices (under $120, $120 to $179, $180 and over); they change by themselves if prices change.
- Every product is offered in EU 40 to 46; the size filter narrows the list through the sample stock (see "Sample stock" above).
- The Newest sort uses the sample "New" tag, not a real date.

## Product pages (Phase 3)

- Every gallery image is a placeholder (side, pair, detail per colour).
- The suede care guide (`src/data/care.ts`), the "How to measure" steps in the size guide and the product `details` lists are first drafts in the brief's voice. The care guide is general suede care, not tested on a real Halden material.
- Reviews: filled in Phase 5 (see "Sample reviews" below).

## Cart and checkout (Phase 4)

- Shipping rates are sample values: Standard free at or over $200, otherwise $12 (`STANDARD_SHIPPING_RATE`); Express $25 (`EXPRESS_SHIPPING_RATE`), in `src/data/store.ts`. Taxes are not calculated, and the pages say so.
- The country list in the checkout (`COUNTRIES` in `src/lib/checkout.ts`) is a short sample list.
- Order numbers are samples (`HLD-SAMPLE-` and four random digits), labelled as such. No order exists anywhere.
- Cart, checkout and confirmation copy is first draft in the brief's voice.

## Sample reviews (Phase 5)

- All 70 reviews in `src/data/reviews.ts` are intentional sample content for the concept store: invented reviewers (first name plus initial, illustrated initials, no photos), invented text, dates counted back from a fixed sample date (2026-12-01), sample "helpful" counts. They are labelled "Sample reviews, concept store" wherever they show, and no review or rating markup is generated. Replace or remove them all if the store ever goes beyond a concept; averages, counts and fit shares are computed from the data and follow by themselves.
- The star ratings on product cards and under the product title come from the same sample data.
- "Write a sample review" and "Helpful" keep their result in the tab's sessionStorage only; a real store would need moderation, a backend and a privacy notice.

## Copy

- Product taglines, descriptions and care text are first drafts written from the brief's build facts, in the brief's voice. The "complete the look" pairings in `src/data/products.ts` are a first choice (each from another collection) and can be changed.

## Content pages (Phase 6a)

- About images: the three materials placeholders (`materials-suede`, `-stitching`, `-sole`); slots and sizes in docs/image-recon.md, section 8.
- Copy for About (`src/data/about.ts`), the FAQ (`src/data/faq.ts`), care, shipping and returns, contact, privacy and terms is first draft in the brief’s voice. The making steps are general craft, written as design intent, not a description of a real Halden workshop.
- Foot lengths per size (`footCm` in `src/data/sizes.ts`) come from a common conversion (EU / 1.5 - 1.5 cm), approximate like the UK and US columns. Confirm on a real last before any real production.
- Delivery estimates (`DELIVERY_ESTIMATES` in `src/data/store.ts`) are samples and labelled so.
- The contact form sends and stores nothing; a real store would need a provider and a privacy notice. Privacy and terms are short concept versions, not legal text.
