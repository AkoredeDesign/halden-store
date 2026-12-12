# Placeholders

What is not final yet. Remove an entry when the real thing lands.

## Product images: all placeholders

- Every product, collection and materials image is a generated SVG in `public/placeholders/` (tinted tile, soft shoe silhouette, product name). Regenerate with `npm run generate:placeholders`.
- Real images drop in with no code change: save them as `public/products/<handle>-<colour>-<view>.<ext>` (views: `side`, `pair`, `detail`, and `ashby-stone-hero` for the hero cut-out), `public/collections/<court|loafer|cork>.<ext>`, `public/materials/<suede|stitching|sole>.<ext>`. Formats: avif, webp, png, jpg. The file list refreshes on `npm run dev` and `npm run build`.
- `npm run check:images` shows which Batch 1 (12) and Batch 2 (39) images exist and which are missing.
- Real images are assumed to be 4:5 at 1600 x 2000 for layout until Phase 7 sets exact sizes.
- Detail close-ups are planned per product (primary colour) in the brief; other colours show their own placeholder until Phase 3 decides how detail shots are shared between colours.

## Sample tags

- Tags in `src/data/products.ts` are sample data, not sales claims: Ashby and Marlo "New", Merrow "Back in stock", Ellis "Bestseller".

## Sample variant availability

- Every variant is `availableForSale: true`. Sold-out states are not modelled yet.

## Size conversion

- The EU to UK and US table in `src/data/sizes.ts` is a common men's conversion, not measured on a real last. Confirm before any real production.

## Concept notices: pending

- The notice "Concept store by Ecom Elevate, no real orders" is defined (`CONCEPT_NOTICE` in `src/data/store.ts`) but not shown yet. It goes in the footer (Phase 1) and on the last checkout step (Phase 4). Reviews get "Sample reviews, concept store" (Phase 5).
- Until then the holding page at `/` says "Concept store by Ecom Elevate. Opening soon."

## Fonts: default, not chosen

- Pairing B (Newsreader and Instrument Sans) is the working default. The owner picks from `/dev/fonts`; switch by editing the one import in `src/styles/fonts.ts`.

## Copy

- Product taglines, descriptions and care text are first drafts written from the brief's build facts, in the brief's voice. The "complete the look" pairings in `src/data/products.ts` are a first choice (each from another collection) and can be changed.
