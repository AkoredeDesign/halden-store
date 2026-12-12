# Placeholders

What is not final yet. Remove an entry when the real thing lands.

## Product images: all placeholders

- Every product, collection and materials image is a generated SVG in `public/placeholders/` (tinted tile, soft shoe silhouette, product name). Regenerate with `npm run generate:placeholders`.
- Real images drop in with no code change: save them as `public/products/<handle>-<colour>-<view>.<ext>` (views: `side`, `pair`, `detail`, and `ashby-stone-hero` for the hero cut-out), `public/collections/<court|loafer|cork>.<ext>`, `public/materials/<suede|stitching|sole>.<ext>`. Formats: avif, webp, png, jpg. The file list refreshes on `npm run dev` and `npm run build`.
- `npm run check:images` shows which Batch 1 (12) and Batch 2 (39) images exist and which are missing.
- Real images are assumed to be 4:5 at 1600 x 2000 for layout until Phase 7 sets exact sizes.
- Detail close-ups are planned per product (primary colour) in the brief; other colours show their own placeholder until Phase 3 decides how detail shots are shared between colours.

## Sample tags

- Tags in `src/data/products.ts` are sample data, not sales claims: Ashby, Soren, Quay, Marlo and Tobin "New"; Merrow "Back in stock"; Ellis "Bestseller"; Calder no tag (set 2026-12-12).

## Sample variant availability

- Every variant is `availableForSale: true`. Sold-out states are not modelled yet.

## Size conversion

- The EU to UK and US table in `src/data/sizes.ts` is a common men's conversion, not measured on a real last. Confirm before any real production.

## Concept notices

- Shown in the footer on every page and in the phone menu: "Concept store by Ecom Elevate. No real orders." (`CONCEPT_NOTICE` in `src/data/store.ts`). Still to come: the last checkout step (Phase 4, same constant) and "Sample reviews, concept store" (Phase 5).
- The holding page is gone; `/` is the Phase 1 home page.

## Temporary routes

- `/products/[handle]`, `/cart`, `/about`, `/size-guide` are "This page is being built" pages (the collection pages are real since Phase 2). The list, with the phase that replaces each, is in BUILD-PLAN.md under "Temporary routes to replace". The footer's "Fit notes" link points at `/size-guide#fit-notes`, an anchor the Phase 6 page must provide.

## Home page (Phase 1)

- Every image on the home page is a placeholder: the hero shoe (`ashby-stone-hero`), the three collection tiles and the card images. Alt texts describe the intended photos (for example "Court collection: suede shoes on a warm surface").
- The New arrivals row shows the products with the sample tags New or Back in stock, in catalogue order: Ashby, Merrow, Soren, Quay, Marlo, Tobin (6 cards). Changing a tag in `src/data/products.ts` changes the row.
- "Shop all" in New arrivals, the desktop nav, the phone menu and the footer links to `/collections/all` (Phase 2).
- The newsletter form validates and thanks inline, but nothing is sent or stored. A real list needs a provider and a privacy notice.
- Favourites are saved in the browser (`halden:favourites`) but there is no favourites page yet (Phase 6). The bag badge reads `halden:cart`, always 0 until Phase 4.
- Copy written for Phase 1 (hero, section intros, promises, newsletter, "being built" pages) is first draft in the brief's voice.

## Collection pages (Phase 2)

- The collection banner images are placeholders (`collection-court`, `-loafer`, `-cork`). `/collections/all` uses `collection-all`, which is not in the brief's image batches; a real `public/collections/all.<ext>` is optional and is used automatically if added.
- Collection copy ("All shoes", the descriptions, the empty-state lines) is first draft in the brief's voice.
- Price bands come from the sample prices (under $120, $120 to $179, $180 and over); they change by themselves if prices change.
- Every product is offered in EU 40 to 46 with every variant for sale, so the size filter does not narrow the list yet. It will once sold-out variants are modelled.
- The Newest sort uses the sample "New" tag, not a real date.

## Copy

- Product taglines, descriptions and care text are first drafts written from the brief's build facts, in the brief's voice. The "complete the look" pairings in `src/data/products.ts` are a first choice (each from another collection) and can be changed.
