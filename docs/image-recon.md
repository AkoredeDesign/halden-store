# Image recon

Read-only inventory of every image slot, taken from `main` at `11d61a2` (2026-12-14). Sources: `docs/halden-brief.md` (Image brief, Catalogue, Phase plan), DESIGN.md, MOTION.md, PLACEHOLDERS.md, `src/lib/images.ts`, `src/data/product-images.ts`, `src/data/products.ts`, `src/data/collections.ts`, `scripts/lib/image-plan.mjs`, `scripts/check-images.mjs`, `scripts/scan-images.mjs`, `scripts/generate-placeholders.mjs`, and every component and CSS module that renders an `<img>`. Rendered boxes were read once in Chrome on the existing production build at 390, 768 and 1440 (reduced motion on, so boxes are at rest); the rest is computed from the CSS.

## 1. File naming and rules

### What the code expects

| Kind | Path the helper looks for | Placeholder used when missing |
| --- | --- | --- |
| Product view | `public/products/<handle>-<colour>-<view>.<ext>` | `public/placeholders/<handle>-<colour>-<view>.svg` |
| Hero cut-out | `public/products/ashby-stone-hero.<ext>` | `public/placeholders/ashby-stone-hero.svg` |
| Collection | `public/collections/<court\|loafer\|cork\|all>.<ext>` | `public/placeholders/collection-<handle>.svg` |
| Materials | `public/materials/<suede\|stitching\|sole>.<ext>` | `public/placeholders/materials-<name>.svg` |

- `<ext>`: `avif`, `webp`, `png`, `jpg`, `jpeg`, preferred in that order when several exist. Lower case only: the lookup builds `name.ext` in lower case, so `ashby-stone-side.PNG` is scanned but never matched.
- Handles: `ashby calder merrow ellis soren quay marlo tobin`. Colours: `stone sand espresso`. Views: `side pair detail` (plus `hero` for the one cut-out).
- Files are picked up by `scripts/scan-images.mjs`, which runs before `npm run dev` and `npm run build` and writes `src/data/generated/image-files.ts`. No code change needed; a new file needs a new build.
- Every image is given `width=1600 height=2000` (`IMAGE_SIZE`), whatever the real file's size. CSS sets the box and `object-fit`, so a different aspect still lays out without shift, but it is cropped (see Risks).
- No view falls back to another view or colour: a missing file shows its own placeholder.
- `next/image` serves AVIF first and WebP as the fallback since Phase 8a; the hero shoe is the exception, served as fixed WebP files (`src/lib/hero-image.ts`). SVG placeholders are served as is.

### Every request the site can make (catalogue: 8 products, 18 colourways)

| Product | Collection | Colours (first = primary) | Files (side, pair, detail each) |
| --- | --- | --- | --- |
| ashby | court | stone, sand, espresso | 9 (+ `ashby-stone-hero`) |
| calder | court | sand, espresso | 6 |
| merrow | court | stone, sand | 6 |
| ellis | loafer | sand, espresso | 6 |
| soren | loafer | sand, stone, espresso | 9 |
| quay | loafer | stone, espresso | 6 |
| marlo | cork | sand, espresso | 6 |
| tobin | cork | sand, stone | 6 |

| Group | Count |
| --- | --- |
| Product views: 18 colourways x 3 views | 54 |
| Hero cut-out | 1 |
| Collections: court, loafer, cork, all | 4 |
| Materials: suede, stitching, sole (rendered on `/about` since Phase 6a) | 3 |
| **Total file names the code can request** | **62** (all rendered since Phase 6a) |

### Brief's image rules and prompt template (verbatim from `docs/halden-brief.md`)

```
Image brief
The store lives on its product images, so every shot follows one recipe: the same light, the same background, the same crop. Start with the first batch only; the site is built with placeholders and each image is swapped in when it exists.
Batch 1: needed for phase 1 (12 images)
Shot
View
Count
Hero shoe: Ashby in Stone
Single shoe, three-quarter view, tilted up about 20 degrees, plain background, cut out
1
Product card images
Side profile, primary colour of each of the 8 products
8
Collection tile images
Court, Loafer, Cork: styled still life, shoe on a warm surface
3
Batch 2: product pages (about 40 more, in this order)
1.  Every other colourway, side profile (10 images).
2.  Top-down pair for every colourway (18 images).
3.  One close-up detail per product: suede grain, stitching, buckle or sole (8 images).
4.  Materials story: suede close-up, stitching close-up, sole cross-section (3 images).
Format: 4:5 portrait, 1600 px on the long side minimum, background colour #F4EFE7 for cards (the site will convert to AVIF and WebP and resize). File names: product-colour-view, for example ashby-stone-side.png. The hero shoe and anything that parallaxes needs a clean cut-out with a transparent background: generate on a plain flat background, then remove it with any background remover and check the edges.
Prompt template. Keep the wording identical between shots; only change the bracketed parts.
Studio product photograph of a men's [STYLE DESCRIPTION] in [COLOUR] suede,
[VIEW], soft diffused daylight from the upper left, warm oatmeal seamless
background (#F4EFE7), gentle natural shadow under the shoe, 85mm lens,
visible suede nap and tonal stitching, clean premium e-commerce catalogue
style, 4:5 portrait, no logos, no text, no brand marks, no people
Placeholder
Example
[STYLE DESCRIPTION]
low-top court sneaker with a thick gum rubber cupsole and a cream leather heel tab
[COLOUR]
stone grey-beige
[VIEW]
pure side profile, toe pointing left, whole shoe in frame, centred
Other views: three-quarter view from above, one shoe angled up 20 degrees (hero), top-down view of the pair side by side, toes aligned (pair), macro close-up of the stitching and suede grain (detail). Collection tiles: replace the background with rumpled off-white linen or warm plaster wall with a soft window shadow, and add styled still life.
Keeping it consistent and safe
• Generate the first image of each product, approve it, then make its other colours and views from that image ("same shoe, change only the colour") if your tool supports a reference image.
• Never use real brands or models in a prompt, and do not upload other brands' photos as references. Describe original shapes in plain words.
• AI tools often invent small logos or text on the tongue, heel or sole. Check every image at full size and regenerate or clean up any that have them.
• Keep the lace, sole thickness and toe shape the same across colours of one product.
```

### What the code does that the brief does not say

| Code behaviour | Brief |
| --- | --- |
| Detail view is per colour (18 files, `<handle>-<colour>-detail`), decided in Phase 3 | One detail per product (8) |
| `collection-all` banner for `/collections/all` (optional `public/collections/all.<ext>`) | Not listed |
| Hero file name `ashby-stone-hero` (view `hero`) in `public/products/` | Name not given |
| Collection files are `public/collections/<handle>`, materials `public/materials/<name>` (not product-colour-view) | Only product-colour-view given |
| One collection image per collection serves both the home tile and the collection page banner | Tiles only |
| CSS adds its own rotation (-6 deg) and scale (1.25 phone, 1.1 from 768 px) to the hero cut-out, and its own soft shadow under it | Not mentioned |
| Card and gallery frames behind the image are sand `#E6DCCB`, not oatmeal | Background `#F4EFE7` |
| Placeholder product views use the collection tint as background (court sand, loafer stone, cork cork) | Background `#F4EFE7` |
| Lower-case extensions only; formats avif, webp, png, jpg, jpeg | "the site will convert to AVIF and WebP" |
| No hover view swap on cards; the brief's hover swap is the colour dot crossfade (same view, other colour) | Same |

## 2. Every slot

Sizes are CSS px of the visible frame (w x h). "Export" is the smallest file that stays sharp at 2x on the largest frame; 1600 x 2000 (brief minimum) covers every slot except where noted.

| # | Slot | Files | Where | 390 | 768 | 1440 | Export (2x) | Fit, focal point, crop | Overlays (keep clear) | Cut-out or full-bleed | Placeholder now |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Hero shoe | `ashby-stone-hero` | `/` `Hero.tsx` stage | stage 334 x 361; image drawn 289 x 361, scaled 1.25 → ~361 x 451 | stage 340 x 798; drawn 340 x 425, x1.1 → ~374 x 468 | stage 658 x 684; drawn 547 x 684, x1.1 → ~602 x 752 | 1600 x 2000 (needs ~1204 x 1504) | `contain`, centred, rotated -6 deg by CSS, overflows stage by the scale; nothing cropped. Phone: stage sits between headline and buttons; desktop: right column | Glass chips on the stage: top-left (desktop 18 % down), right edge at 42 % height, bottom-left 4 % in (desktop 14 % up). Giant "HALDEN" word behind (desktop low, under the shoe). CSS shadow at 22 % from the stage bottom | Transparent cut-out, no baked floor shadow (CSS draws one) | Ashby side silhouette in stone, rotated -20 deg, transparent, name text below |
| 2 | Collection tile, Court | `collections/court` | `/` `CollectionsBento` | frame 350 x 263 (4:3); drift box 350 x 284 | frame 425 x 533 (tall, spans 2 rows) | frame 732 x 714 | 1600 x 2000 ok (needs ~1464 x 1542) | `cover`, centred; drift box 108 % of frame height, moves ±4 %. Phone shows ~60 % of a 4:5 file's height; 1440 ~80 % | None on the image; text is below it | Full-bleed photo | Sand tile, Ashby side silhouette, "Court" |
| 3 | Collection tile, Loafer | `collections/loafer` | `/` `CollectionsBento` | 350 x 263 (4:3) | 283 x 159 (16:9) | 488 x 275 (16:9) | 1600 x 2000 (needs ~976 x 594 of visible area) | `cover`, centred; 16:9 shows only the middle ~45 % of a 4:5 file's height | None | Full-bleed photo | Stone tile, Ellis silhouette, "Loafer" |
| 4 | Collection tile, Cork | `collections/cork` | `/` `CollectionsBento` | 350 x 263 | 283 x 159 | 488 x 275 | as Loafer | as Loafer | None | Full-bleed photo | Cork tile, Marlo silhouette, "Cork" |
| 5 | Collection banner | `collections/court\|loafer\|cork\|all` (same files as 2 to 4) | `/collections/<handle>` `CollectionHeader` | frame 350 x 175 (2:1, above text); drift box 350 x 223 | frame 291 x 320 (right column) | frame 496 x 320; drift box 496 x 368 | 1600 x 2000 ok | `cover`, centred; phone 2:1 shows the middle ~40 % of a 4:5 file's height; 1440 ~52 %. Drifts 24 px phone, 48 px desktop | None on the image; text left (desktop) or below (phone) | Full-bleed photo | Tint tile + silhouette + title; `all` shows two shoes (sand, espresso) |
| 6 | Product card | `<handle>-<colour>-side` (one layer per colour, crossfade) | `/` New arrivals, `/collections/*` grid, product page Complete the look and Recently viewed | New arrivals 281 x 351; grid 169 x 211 | New arrivals 275 x 344; grid 229 x 287 | New arrivals 295 x 369; grid 295 x 369 | 1600 x 2000 (needs ~738 x 922) | `cover` in 4:5: no crop for a 4:5 file. Tilts up to 3 deg on desktop pointer | Tag pill top-left (12 px in; cards under 220 px wide move it to bottom-left 8 px in); heart 44 px top-right (4 px in). Keep ~15 % of each corner and the top/bottom 12 % free of the shoe | Full-bleed studio shot on its background | Collection tint + side silhouette + name, "Colour · side · placeholder" text |
| 7 | Gallery main | `<handle>-<colour>-side\|pair\|detail` (all colours layered) | `/products/<handle>` `Gallery` | 350 x 438 | 728 x 910 | 615 x 769 (computed: 7fr column minus 80 px rail) | 1600 x 2000 minimum (768 needs 1456 x 1820); 2000 x 2500 if the tool allows (2x zoom) | `cover` 4:5, no crop. Pointer zoom 2x follows the cursor; the whole frame must hold detail at 2x | None. Dots below (phones), thumbnails left (from 1024) | Full-bleed | Tint + side/pair/detail art |
| 8 | Gallery thumbnails | same 3 views | `Gallery` rail, from 1024 px | — | — | 64 x 80 | from the same file | `cover` 4:5 | 2 px espresso active frame slides over | Same file | Same |
| 9 | Lightbox | same 3 views, active colour | `Lightbox` (tap a gallery frame) | ~350 wide at 1x, shown at 2x and panned | idem | stage-fit 4:5 (about 620 x 780 at 1440 x 900), shown at 2x ≈ 1240 x 1560 | 2x zoom on a 2x screen wants ~2500 x 3100; 1600 x 2000 is soft here | `contain` inside a sand stage, panned by drag | Close, previous, next buttons outside the image | Same file | Same |
| 10 | Cart line | `<handle>-<colour>-side` | Cart drawer and `/cart` (`CartLines`) | 80 x 100 | 96 x 120 (wider screens) | 96 x 120 | from the side file | `cover` 4:5, 12 px radius | None | Same file | Same |
| 11 | Order line | `<handle>-<colour>-side` | Checkout summary, review step, confirmation (`OrderLines`) | 64 x 80 | 64 x 80 | 64 x 80 | from the side file | `cover` 4:5, on oatmeal | Quantity badge over the top-right corner | Same file | Same |
| 12 | Fly-to-cart clone | current gallery image (active view and colour) | Add to bag (`fly-to-cart.ts`) | copies the frame box, shrinks to half the bag button | idem | idem | — | `cover`, sand background, 20 px radius | — | Same file | Same |

Not measured in the browser: slots 8 to 12 (computed from CSS) and the gallery main at 1440 (the script's de-duplication kept the thumbnail).

## 3. Views per product

| View | Used in | Colours | Fallback |
| --- | --- | --- | --- |
| `side` (pure side profile, toe left) | Card (all places), card colour-dot crossfade, gallery slide 1 and thumbnail 1, lightbox, cart drawer and `/cart` lines, checkout order lines, fly-to-cart (if slide 1 is showing) | every colour | its own placeholder |
| `pair` (top-down pair) | Gallery slide 2, thumbnail 2, lightbox | every colour | its own placeholder |
| `detail` (macro close-up) | Gallery slide 3, thumbnail 3, lightbox | every colour (18, not 8) | its own placeholder |
| `hero` (3/4, tilted up ~20 deg, cut-out) | Home hero only | Ashby stone only | its placeholder |
| 3/4 view, sole view, top view of one shoe | Not used anywhere | — | — |

- Card hover does not swap to another view; colour dots swap to that colour's `side`.
- Sticky buy bar, search and favourites show no image today (search and favourites are Phase 6; they will most likely reuse the card or `side`).
- A colour filter on a collection page shows that colour's `side` on each card.

## 4. Backgrounds and light

| Place | Colour behind the image | Hex |
| --- | --- | --- |
| Page | `--color-page` oatmeal | `#F4EFE7` |
| Card frame, gallery track and frames, thumbnails, cart thumbs, lightbox stage, fly clone | `--color-surface` sand | `#E6DCCB` |
| Order line thumb (checkout) | `--color-page` oatmeal | `#F4EFE7` |
| Hero panel | gradient 160 deg, `--color-hero-from` sand → `--color-hero-to` oatmeal | `#E6DCCB` → `#F4EFE7` |
| Hero giant word | `--color-hero-word` sand-deep | `#DCCFB9` |
| Tile and banner tint: Court / Loafer / Cork / All | `--color-tile-*` | `#E6DCCB` / `#CDC3B2` / `#B89D7D` / `#E6DCCB` |
| Placeholder product views | the collection tint (as above) | court `#E6DCCB`, loafer `#CDC3B2`, cork `#B89D7D` |
| Placeholder materials panels | sand with an oatmeal disc | `#E6DCCB` |
| Brief's recipe | oatmeal seamless | `#F4EFE7` |

Effects the CSS adds around images:

- Hero: radial shadow under the shoe, `--color-shoe-shadow` `rgb(42 32 26 / 0.24)` (espresso at 24 %), an ellipse 24 px tall, 18 % in from each side, 22 % above the stage bottom, centred, drifting ±6 % sideways over 8 s. Glass chips: `rgb(244 239 231 / 0.62)`, blur, edge `rgb(244 239 231 / 0.9)`.
- Cards and tiles: no resting shadow; on hover `--shadow-hover` (`0 12px 32px -12px rgb(42 32 26 / 0.22), 0 2px 6px rgb(42 32 26 / 0.06)`, straight down) on the frame, not the image. Radii: card 20 px, tile and banner 28 px, hero 36 px (28 px on phones), thumbs 12 px.
- No tints, overlays or filters are applied to any image.

Light direction implied: the placeholders' floor shadow is a flat ellipse centred under the shoe (light from straight above); the hero CSS shadow is also centred. The brief's prompt asks for daylight from the upper left, so photo shadows will fall slightly right. Side placeholders draw the toe on the left, heel right (matches the brief); pair placeholders draw toes pointing up, heels at the bottom.

## 5. Non-product images

| Image | Status in code | Notes |
| --- | --- | --- |
| Collection tiles (court, loafer, cork) | Exists (home bento) | Same files as the banners |
| Collection banner `all` | Exists (`/collections/all`) | Not in the brief's batches; optional |
| Home hero | Exists, one image for all widths | No separate mobile hero; no hero background photo (CSS gradient) |
| Materials story (Phase 6, pinned): suede, stitching, sole | Helper and placeholders exist (`getMaterialsImage`); rendered on `/about` since Phase 6a (section 8); the pinned scene is not built yet | Brief: "suede close-up, stitching close-up, sole cross-section"; panels slide sideways in one pinned section, phones only above 600 px height. Panel size and whether they parallax (and so need cut-outs) are not decided in code |
| Materials marquee | Exists, text only | No image |
| About / Craft page | Built in Phase 6a: three slots, the materials files (section 8) | Brief names no shots for it |
| Journal teaser | Brief's home list only; not built; "whether to add a journal page" is open | No shots named |
| Lifestyle or editorial blocks | None in code or brief | — |
| OG image | None (`layout.tsx` metadata has no `openGraph`; no `opengraph-image` file) | Brief does not ask for one |
| Favicon | `src/app/favicon.ico` and `icon.svg`, the Halden H since Phase 8a (`npm run generate:brand`) | Brief does not ask for one; no `icon` or `apple-icon` files |
| Review avatars | Illustrated initials in code (no image files), by rule | — |
| Size guide, 404 | Built in Phase 6a: inline SVG line drawings only (measuring steps, the odd pair), no image files | — |
| Search, favourites | No images in code; Phase 6 | — |

## 6. Totals and batches

| Batch | Contents | Brief count | Code (`check:images`) |
| --- | --- | --- | --- |
| 1 | Hero 1 + card side (primary) 8 + collection tiles 3 | 12 | 12 |
| 2.1 | Other colourways, side | 10 | 10 |
| 2.2 | Pair, every colourway | 18 | 18 |
| 2.3 | Detail, one per product (primary colour) | 8 | 8 |
| 2.4 | Materials | 3 | 3 |
| **2 total** | | "about 40" | 39 |
| Outside both batches, but rendered today | Detail for the 10 non-primary colourways; `collections/all` | — | 11 (not listed by `check:images`) |
| **All** | | 51 | 62 file names (59 rendered today) |

Recommended generation order (most seen first):

1. `ashby-stone-hero` (first screen, LCP on `/`).
2. 8 primary `side` shots: ashby-stone, calder-sand, merrow-stone, ellis-sand, soren-sand, quay-stone, marlo-sand, tobin-sand (cards on `/` and every grid; gallery slide 1; cart). Approve the recipe on Ashby before the rest.
3. `collections/court`, `loafer`, `cork` (home bento and the three banners).
4. 10 other-colour `side` shots (colour dots on every card, gallery colour switch).
5. 18 `pair` shots (gallery slide 2).
6. 18 `detail` shots, primary colours first (gallery slide 3).
7. `collections/all` (one banner).
8. 3 materials images, after Phase 6 fixes their panel size.

Mismatches between brief and code:

- Detail: brief 8, code 18 (one per colour). `check:images` still lists 8, so it reports "complete" while 10 detail slots show placeholders.
- `collection-all`: requested by the code, in no batch.
- Background: brief `#F4EFE7` for cards; card and gallery frames are `#E6DCCB`, placeholders use the collection tint.
- Brief says "4:5 for cards"; collection tiles and banners are shown at 4:3, 16:9, 2:1 and roughly 1:1, from the same file.
- Materials images sit in Batch 2 (the phase plan ties Batch 2 to Phase 3), but nothing renders them until Phase 6 ("Batch 2 close-ups").

## 7. Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Product shots on `#F4EFE7` (brief) inside sand frames on an oatmeal page | Cards and gallery read as oatmeal on oatmeal, not "one step darker" (DESIGN.md); the sand frame never shows because `cover` fills it | Owner decides: shoot on sand `#E6DCCB`, on the collection tint as the placeholders do, or on transparent (cut-outs) so the CSS surface shows |
| Mixed backgrounds between shots | Crossfade between colours or views flashes a tone change | One background per view type, same hex, no vignette |
| Collection images composed for 4:5 | Same file is cropped to 4:3, 16:9, 2:1 and ~1:1, plus a ±4 % drift; a subject near the top or bottom gets cut, worst on the 2:1 phone banner (middle ~40 % shown) and the 16:9 Loafer and Cork tiles (~45 %) | Keep the shoe and props inside the middle 40 % horizontal band, centred, with plain surface above and below; or export 3:2 landscape (layout still works, `width`/`height` attributes stay 1600 x 2000) |
| Hero cut-out with a baked shadow | Doubles the CSS shadow, which also drifts, so the baked one slides apart from it | Cut out without a floor shadow |
| Hero cut-out with loose margins | `contain` plus scale 1.25: a lot of empty margin makes the shoe small; a shoe touching the edges gets clipped by the stage at 1.25 | Shoe fills about 80 % of the 4:5 frame, centred, transparent around it |
| Hero angle | The shot's 20 deg tilt plus the CSS -6 deg rotation and the load and scroll rotations | Check the combined angle on `/` before approving |
| Hero cut-out edges | Halo or fringe shows on the light gradient and over the sand-deep "HALDEN" word, and through the frosted chips | Check edges at 2x on `#E6DCCB` and `#DCCFB9` |
| Card corners | Tag (top-left, or bottom-left on narrow cards) and heart (top-right) sit over the image | Shoe centred with clear corners |
| Toe direction or position varies between colours | Dot crossfade shows the shoe jumping | Same framing, toe left, same scale for every colour of a product |
| Light from the upper left vs centred CSS shadow | Small mismatch next to the hero only | Soft, diffused light keeps it unnoticeable |
| Lightbox and zoom at 2x | 1600 x 2000 is soft at 2x zoom on a 2x screen | Export product views at 2000 x 2500 or more if the tool allows |
| Upper-case extension, wrong colour handle, extra suffix | File is ignored, placeholder stays, no error | Exact lower-case names; run `npm run check:images` (Batch 1 and 2 only) and look at the page |
| Real images heavier than SVG placeholders | Layout shift stays 0 (fixed boxes), but LCP on `/`, collection pages and product pages gets slower | Phase 7: AVIF/WebP and sizes; the hero and first gallery image are already preloaded with high priority |

## 8. About page slots (Phase 6a)

Added on branch `phase-6a/pages` (2026-12-14). The About page reuses the existing materials helper, so these are the brief’s Batch 2.4 files (`public/materials/<name>.<ext>`, placeholder `public/placeholders/materials-<name>.svg`). Each sits in a `ParallaxImage` frame: `object-fit: cover`, centred, 28 px radius, sand behind; the image drifts 0 to 40 px (desktop) or 0 to 24 px (phones) inside a box 40 px taller than the frame, so about 40 px of extra height is cropped at the top or bottom as it moves. Never faded. Measured in Chrome on the production build, reduced motion (boxes at rest).

| # | Slot (`data-image-slot`) | File | Alt text | 390 frame (drift box) | 768 | 1440 | Ratio by width | Export (2x) | Crop and focal point |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 13 | `about-intro` | `materials/suede` | Close-up of brushed suede in a warm sand colour | 350 x 263 (350 x 303) | 728 x 546 (728 x 586) | 497 x 621 (497 x 661) | 4:3 below 1024 px, 4:5 from 1024 px (right column) | 1600 x 2000 covers it (needs ~1456 x 1172 at 768, ~994 x 1322 at 1440) | Texture fills the frame edge to edge; a 4:3 crop shows the middle ~60 % of a 4:5 file’s height, so no single subject near the top or bottom. In the first screen on desktop (loaded eagerly). |
| 14 | `about-craft` | `materials/stitching` | Close-up of tonal stitching along a suede seam | 350 x 263 (350 x 303) | 728 x 546 (728 x 586) | 490 x 613 (490 x 653) | 4:3 below 1024 px, 4:5 from 1024 px (left of the timeline) | 1600 x 2000 | Seam running through the centre (diagonal or horizontal), so both the 4:3 and 4:5 crops keep it. |
| 15 | `about-materials` | `materials/sole` | Cross-section of a shoe sole, showing the rubber layers | 350 x 263 (350 x 303) | 728 x 364 (728 x 404), 2:1 | 1240 x 472 (1240 x 512), 21:8 | 4:3 below 640 px, 2:1 from 640 px, 21:8 from 1024 px | **Landscape, at least 2480 x 1024** (21:8 at 2x); a 4:5 1600 x 2000 file is soft here (only 1600 px wide for a 2480 px need) | Keep the sole section inside the middle ~40 % horizontal band (the 21:8 crop of a 4:5 file shows the middle ~33 %). A landscape 3:1 export (e.g. 2600 x 1000) with plain surface above and below suits all three ratios. |

Note for the pinned materials scene: built in Phase 6b with square frames, see section 9. The `sole` file is best made landscape for both.

## 9. Materials story slots (Phase 6b)

Added on branch `phase-6b/scenes` (2026-12-14). The pinned materials story on the home page uses the same three files as section 8 (`getMaterialsImage`: suede, stitching, sole). Every frame is **square (1:1)**, `object-fit: cover`, centred, 28 px radius, sand behind, at most 560 px a side (`--story-frame-max`). The image sits in a drift box 40 px wider than the frame on each side (it moves sideways up to 40 px on desktop, 24 px on phones), so up to about 80 px of width is cropped as well. Slots: `story-suede`, `story-stitching`, `story-sole`.

- Pinned on phones, the frame takes the height left under the text (about 220 to 320 px a side at 390 x 844; about 170 px at 320 x 640). Pinned on desktop, up to 560 x 560 in the right column. Stacked (reduced motion, short screens, no JavaScript): the full column width, square (350 x 350 at 390, up to 560 x 560 from 768 px).
- A 4:5 portrait file (suede, stitching) shows its middle 80 percent of height; the 3:2 landscape sole file its middle ~67 percent of width. A 1600 x 2000 portrait file and a 2400 x 1600 landscape file both cover a 560 px square at 2x (1120 px plus the drift).
- Focal point: centred for all three. The sole cross-section must sit within the middle half of a landscape file's width to show in both the About 21:8 crop and this square crop.

## 10. Preparing images (`npm run images:prepare`, Phase 7 prep)

Added on branch `phase-7/images` (2026-12-15). `scripts/prepare-images.mjs` turns source photos into the WebP files the image helper reads. It uses sharp, which Next.js already installs; there is no new dependency.

**Input.** `image-source/` (git-ignored; the script only reads it). Names must be lower case and match a name the site requests (`scripts/lib/image-plan.mjs`, the list `check:images` uses); anything else is skipped and reported. Formats: png, jpg, jpeg, webp.

| Source | Output |
| --- | --- |
| `image-source/<product>-<colour>-<view>.<ext>` or `image-source/products/...` | `public/products/<product>-<colour>-<view>.webp` |
| `image-source/collections/<handle>.<ext>` | `public/collections/<handle>.webp` |
| `image-source/materials/<name>.<ext>` | `public/materials/<name>.webp` |

**Usage.** `npm run images:prepare -- --dry-run` encodes everything in memory and prints the table without writing. `npm run images:prepare` writes the files (WebP quality 88; alpha kept only for the hero). Then `npm run dev` or `npm run build` refreshes `src/data/generated/image-files.ts`. If an `.avif` of the same name exists in `public/`, it wins over the WebP, and the script warns.

**Rules by type.** The background is the per-channel median of the outer 20 px border.

| Type | What the script does | Warnings |
| --- | --- | --- |
| side | Finds the subject box: pixels more than 18 levels from the background, ignoring rows and columns with fewer than 0.2 % subject pixels. Scales the shoe to 75 % of the output width and centres it horizontally, at 46 % of the height (slightly above the middle), on a 2000 x 2500 canvas filled with the background colour. Keeps a 5 % margin of the source around the box. | Upscaling over 1.5x; subject touching the frame edge; height-limited (subject taller than 90 % of the canvas at the target width) |
| pair | The same, with the subject height at 70 % of the canvas height (width capped at 90 %) | Landscape source; upscaling over 1.5x |
| detail | Centre cover-crop to 4:5, 2000 x 2500 | Ratio more than 10 % from 4:5; upscaling over 1.5x |
| hero | Needs a real alpha channel with transparent pixels, otherwise the file **fails** (no background removal is guessed). Trims to the visible pixels (alpha over 8) and places the shoe at 80 % of the width, centred, on a transparent 2000 x 2500 canvas | Reports the average colour of the semi-transparent edge pixels (alpha 16 to 239) and flags a white fringe when every channel averages 200 or more; upscaling over 1.5x |
| collections | Cover to 1:1, 2000 x 2000 | Source not square; upscaling over 1.5x |
| materials | suede and stitching as detail (4:5, 2000 x 2500); sole cover to 3:2, 3000 x 2000 (sections 8 and 9) | Ratio more than 10 % off; upscaling over 1.5x |

All types: a background more than 6 levels from the median background of its group (side, pair, detail, collection, sole) in any channel is flagged. Transparency in a non-hero source is flattened onto white, with a warning. A second source file for the same output name is skipped.

**Table.** File, source size, scale, output path and size, kB, warnings (with the background colour), then the total output size. The exit code is 1 if any file was skipped or failed.

**Not changed by this script.** `src/lib/images.ts` still declares every image as 1600 x 2000 (4:5). The frames use `object-fit: cover`, so 2000 x 2500, 1:1 collection files and a 3:2 sole all display. Setting the helper's declared size per type is a Phase 7 site change.
