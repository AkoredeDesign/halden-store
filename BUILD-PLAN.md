# Halden build plan

From `docs/halden-brief.md`. The build runs in 9 phases, each on its own branch with a Vercel preview the owner checks on a phone before saying "merge". Working rules are in `CLAUDE.md`.

## Phases

- [x] **0. Foundations**: new repo, Next.js and TypeScript, design tokens, motion.ts, handoff docs (CLAUDE.md, DESIGN.md, MOTION.md, BUILD-PLAN.md), typed product data for all 8 products with placeholder images, Vercel deploy, noindex.
  - Owner checks: the public link opens with no password in a private tab.
  - Needs from owner: create the empty repo and connect Vercel.
- [x] **1. Home** (built on branch `phase-1/home`, approved by the owner on a phone and merged into `main` on 2026-12-12): full-screen hero with load and scroll motion, glass chips, collections bento with side-in tiles, new arrivals row, marquee, footer wordmark, header behaviour.
  - Owner checks: hero fills the first screen, tiles slide from the sides, scrolling stays smooth.
  - Needs: Batch 1 images (can arrive later).
- [x] **2. Collections** (built on branch `phase-2/collections`, approved by the owner on a phone and merged into `main` on 2026-12-12): collection pages, product card system, side-in grid, filters, sort, mobile filter sheet, page-change wipe.
  - Owner checks: filters and sorting, cards animate once, wipe feels quick.
  - Needs: none.
- [x] **3. Product page** (built on branch `phase-3/product`, approved by the owner on a phone and merged into `main` on 2026-12-13): gallery with zoom, colour dots, size picker, size guide, fit note, materials and care, sticky buy bar.
  - Owner checks: swiping the gallery, size pop, sticky bar.
  - Needs: Batch 2 images (can arrive later).
- [ ] **4. Cart and checkout**: cart drawer, fly-to-cart, cart page, free-shipping bar, 3-step concept checkout, confirmation.
  - Owner checks: add to bag feel, drawer, checkout on a small phone.
  - Needs: none.
- [ ] **5. Reviews**: rating summary, list, sort, filter, fit meter, review form, sample reviews for all 8 products, sample label.
  - Owner checks: reviews read as real but are clearly labelled.
  - Needs: none.
- [ ] **6. Signature scenes**: pinned materials story, about and craft page, size guide page, utility pages, 404, search overlay, favourites.
  - Owner checks: the pinned section on a phone, search.
  - Needs: Batch 2 close-ups.
- [ ] **7. Images and polish**: real images swapped in, AVIF and WebP, performance pass, accessibility pass, reduced motion, Safari and Android checks.
  - Owner checks: real device test on a phone.
  - Needs: remaining images.
- [ ] **8. Launch**: concept notices, noindex check, README, PageSpeed run on production, a case-study entry for Ecom Elevate /work.
  - Owner checks: final walk-through.
  - Needs: final approval.

### Phase 0 status

Done and merged into `main` (fast-forward) on 2026-12-11: scaffold, tokens and checks, font pairings and `/dev/fonts`, product data, placeholder images and image helper, app shell with noindex, handoff docs, Vercel deploy at https://halden-store-phi.vercel.app. Font pairing B chosen by the owner.

### Phase 1 status

Done and merged into `main` (fast-forward) on 2026-12-12, after the owner approved the preview on a phone with no design or motion changes and asked for four fixes (fonts re-tested, sample tags, notice wording, bundle report). Built: motion foundation (GSAP after the licence check, context hook, Reveal, no-flash script, shared pause), header with phone menu, full-screen hero with load and scroll motion, collections bento, product card and New arrivals row, materials marquee with pause, promises row, footer with newsletter and giant wordmark, temporary routes. Playwright production suite passes (axe 0 at 390 and 1440 and with the menu open, no overflow at 320, 390, 768 and 1440 while scrolling, layout shift 0, reduced motion, no JavaScript, hero height, header, menu). Screenshots and videos: `docs/screenshots/phase-1/`. The temporary "being built" routes below still exist after the merge; each is replaced in the phase named.

### Phase 2 status

Done and merged into `main` (fast-forward) on 2026-12-12, after the owner approved the preview on a phone and asked for three fixes (home hero layout shift at 320, filtered URLs, sample stock). Built on `phase-2/collections`: fonts back to `display: swap`; `/collections/court`, `loafer`, `cork` and `all` prerendered, with a real 404 status for unknown handles (`src/proxy.ts`); "Shop all" links; collection header banner; toolbar with sort, inline filters (desktop) and a filter sheet (phones and tablets), chips, URL state and a live count; the product grid with side-in and rise reveals and the filtered fade-up; the page-change wipe with focus management. Playwright: `tests/e2e/collections.spec.ts`. Screenshots and videos: `docs/screenshots/phase-2/`.

### Phase 3 status

Done and merged into `main` (fast-forward) on 2026-12-13, after the owner approved the preview on a phone and asked for one fix (the Marlo fit line). Built on `phase-3/product`: `/products/[handle]` for the 8 products, prerendered, real 404 for other handles (the Phase 2 proxy), "Ashby | Halden" titles, noindex, no structured data. Product data gains `fit` (-1, 0, 1), `details` and `careNote`; the suede care guide is `src/data/care.ts`. Page: gallery (swipe and dots on phones, thumbnail rail from 1024 px, cursor zoom on pointer devices, full-screen lightbox), named colour swatches with `?colour=`, size picker with sold-out sizes, size guide drawer, fit scale, add to bag into the cart store with a check morph and a badge bounce, "View bag" link, sticky buy bar below 1024 px, accordions (Details, Materials, Care, Shipping and returns), Complete the look, Recently viewed, and an empty `#reviews` slot for Phase 5. Code in `src/components/product-page/`. Playwright: `tests/e2e/product.spec.ts` (40 tests; the product page's smoke coverage moved there from `shell.spec.ts`). Screenshots: `docs/screenshots/phase-3/`.

## Temporary routes to replace

Added in Phase 1 so no link on the site 404s. Each is a branded "This page is being built" page (`src/components/coming-soon/ComingSoon.tsx`) with a link home, real title and description, noindex, and status 200. Replace each in the phase named, then delete its row.

| Route | File | Replaced in |
| --- | --- | --- |
| `/cart` | `src/app/cart/page.tsx` | Phase 4. Cart and checkout |
| `/about` | `src/app/about/page.tsx` | Phase 6. Signature scenes (about and craft) |
| `/size-guide` (also `#fit-notes` from the footer) | `src/app/size-guide/page.tsx` | Phase 6. Signature scenes (size guide) |

## Decisions log

Seeded from the brief's "Decided" list. Add new decisions at the bottom with a date.

- Brand: Halden; men's mature casual suede footwear; 3 collections, 8 products.
- Custom Next.js front end on a free vercel.app address, public, no paid domain.
- Palette: oatmeal, sand, stone, cork, espresso, umber, one cognac accent. Serif headings with a clean sans.
- Hero is full-screen on phones; product cards slide in from the sides on scroll; collections use a tinted bento.
- Motion: four layers, shared timing tokens, GSAP for scroll scenes, strict rules for reduced motion and performance.
- Reviews are fully built and labelled as sample content; no review markup; site is noindex.
- References used for principles only: atoms.com (card system, restraint), a sage-and-cream sneaker layout (hero panel, glass chips, card anatomy), an orange sneaker layout (floating angled hero shoe, tinted category tiles).
- 2026-12-11 (Phase 0): repo name `halden-store` (GitHub `AkoredeDesign/halden-store`).
- 2026-12-11 (Phase 0): font pairing B (Newsreader and Instrument Sans) is the working default until the owner picks.
- December 2026 (Phase 0): the owner chose font pairing B (Newsreader and Instrument Sans). A and C stay in `src/styles/fonts/` for reference only.
- 2026-12-11 (Phase 0): public address https://halden-store-phi.vercel.app (Vercel, production branch `main`).
- 2026-12-11 (Phase 0): fit notes reworded to whole sizes, since sizes are whole EU only: Merrow "Size up if between sizes", Soren "Runs slightly large, size down if between sizes".
- 2026-12-11 (Phase 0): Phase 0 verified (lint, typecheck, check:tokens, build, Playwright production suite with axe 0, no overflow, layout shift 0, noindex, open robots.txt, dev routes 404) and merged into `main` by fast-forward. Commits: 2658e8a scaffold, 791b8a3 design tokens, 819e01c fonts, bad5408 product data, e39ef02 images, c13bdaf app shell, e1141ab handoff docs, then the fit-note and Phase 0 close-out commit. Rollback commit: 7be13b8 (initial scaffold).

- 2026-12-11 (Phase 1): GSAP licence checked (gsap.com/standard-license, effective 2025-04-30, last modified 2025-05-30): GreenSock's Standard "no charge" licence grants free use on any website, commercial included, covering all plugins (ScrollTrigger included). The one exclusion is no-code visual animation builders that compete with Webflow. No attribution is required, but proprietary notices must not be removed; the minifier drops GSAP's banner, so the notice is kept in `public/third-party-licenses.txt`. Installed `gsap@3.15.1` (exact), no wrapper packages.
- 2026-12-11 (Phase 1): no smooth-scroll library; native scrolling everywhere.
- 2026-12-11 (Phase 1): GSAP only in home scenes through `src/lib/gsap.ts`; header, footer, product card and New arrivals row use CSS and plain listeners, so other pages do not load GSAP.
- 2026-12-11 (Phase 1): reduced motion hides nothing (everything visible at once) instead of a 150 ms fade on entry; see MOTION.md.
- 2026-12-11 (Phase 1): fonts switched from `display: swap` to `display: optional` to keep layout shift at 0 (the desktop nav and headline shifted on font swap).
- 2026-12-11 (Phase 1): marquee sits between the collections bento and New arrivals; its "Pause motion" button drives one shared pause state that also stops the hero shadow drift and scroll cue.
- 2026-12-11 (Phase 1): the header is fixed and overlays the hero panel (transparent only when script runs; solid without JS and under reduced motion).
- 2026-12-11 (Phase 1): new palette value `--palette-sand-deep` (#dccfb9), only for the faint giant HALDEN word on the hero.
- 2026-12-11 (Phase 1): footer and phone menu show the notice as two sentences, "Concept store by Ecom Elevate. No real orders."; the brief then still had a one-sentence form for checkout (superseded on 2026-12-12, see below).
- 2026-12-11 (Phase 1): with Cache Components, unknown `/collections/*` and `/products/*` handles show the not-found page with status 200 (the shell streams first; documented in Next 16, noindex is added). Every link on the site uses a known handle.
- 2026-12-12 (Phase 1): font display re-tested. `display: "swap"` with next/font's size-matched fallback (`adjustFontFallback: true`) and preloading was measured on / in a production build (`next start`), Chrome, cache disabled, DevTools Slow 4G (562.5 ms RTT, 1.44 Mbit/s down, 675 kbit/s up), five runs per size, load plus a full scroll. 390x844: CLS 0 in 5 of 5 runs. 1440x900: CLS 0.0000774 in 5 of 5 runs (two shifts as the fonts swap in: the desktop nav moves 8 px as it widens from 263 to 271 px, and one headline word moves 4.6 px). Not 0, so `display: "optional"` stays: under the same conditions it measured CLS 0 in 10 of 10 runs (5 at each size). Trade-off: with `optional` on Slow 4G and an empty cache, the first view rendered in the fallback faces (Times New Roman and Arial, 3 of 3 checks at each size), because the fonts finish about 180 ms after first paint; the web fonts show from the next page view (cached) and on faster connections.
- 2026-12-12 (Phase 1 close-out): GSAP licence finding confirmed for the merge: GreenSock's Standard "no charge" licence (gsap.com/standard-license) allows free use on any website, commercial included, with all plugins (ScrollTrigger included); the only exclusion is no-code visual animation builders that compete with Webflow; no attribution needed, the notice is kept in `public/third-party-licenses.txt`. `gsap@3.15.1` stays the one runtime dependency added in Phase 1.
- 2026-12-12 (Phase 1 close-out): fonts stay `display: "optional"`. `swap` with the size-matched fallback measured CLS 0 at 390x844 (5 of 5 runs) but 0.0000774 at 1440x900 (5 of 5 runs) on Slow 4G with the cache disabled; `optional` measured 0 in 10 of 10 runs. Full numbers in the 2026-12-12 font line above.
- 2026-12-12 (Phase 1 close-out): sample tags changed: New on Ashby, Soren, Quay, Marlo and Tobin; Back in stock on Merrow; Bestseller on Ellis; no tag on Calder. New arrivals shows the New and Back in stock products in catalogue order (Ashby, Merrow, Soren, Quay, Marlo, Tobin; 6 cards) and the first-six fallback is removed. Tags stay sample data (PLACEHOLDERS.md).
- 2026-12-12 (Phase 1 close-out): one notice wording everywhere, "Concept store by Ecom Elevate. No real orders." (`CONCEPT_NOTICE` in `src/data/store.ts`): footer, phone menu, the coming checkout step, the brief, CLAUDE.md, DESIGN.md, README.md. The comma form and `CONCEPT_NOTICE_SENTENCES` are removed.
- 2026-12-12 (Phase 1 close-out): the temporary "being built" routes (`/collections/[handle]`, `/products/[handle]`, `/cart`, `/about`, `/size-guide`) still exist on `main`; see "Temporary routes to replace".
- 2026-12-12 (Phase 1 close-out): merged into `main` by fast-forward after lint, typecheck, check:tokens, check:images, build and the Playwright production suite (73 passed, 3 dev-only skipped). Rollback commit: 59ebd90 (Phase 0 close-out).

- 2026-12-12 (Phase 2): fonts back to `display: "swap"` for both families, with `preload: true` and `adjustFontFallback: true` (size-matched fallback) set explicitly. The owner decided this after the Slow 4G test: `optional` showed Times New Roman and Arial on a slow first visit, while `swap` costs a layout shift of about 0.00008 on desktop only (0 on phones). Layout shift budget from now on: under 0.001 at 1440, exactly 0 at 390 and 320 (`clsLimit` in `tests/e2e/helpers.ts`). This replaces the rule "layout shift 0" for desktop only.
- 2026-12-12 (Phase 2): real 404 status for unknown handles. With Cache Components, `dynamicParams = false` is not available and a `notFound()` in the page runs after the 200 shell has started (Next 16 docs, dynamicParams.md and loading.md "Status codes"). The documented fix is a Proxy check before streaming: `src/proxy.ts` matches only `/collections/:handle` and `/products/:handle`, looks the handle up in `src/data/handles.ts` and rewrites unknown ones to the not-found page with status 404. Product handles are covered too, since it is the same check. Trade-off: on Vercel the proxy runs as a function before those two route groups (a Set lookup, no data loaded).
- 2026-12-12 (Phase 2): `/collections/all` lists every product in catalogue order ("All shoes", tint `--color-tile-all` = sand, placeholder `collection-all`). "Shop all" is the first link in the desktop nav and the phone menu, and the first link in the footer's Shop column; New arrivals' "Shop all" goes there too. Page titles use the form "Court | Halden" as the Phase 2 brief asks (older pages keep "Name · Halden" until their phase).
- 2026-12-12 (Phase 2): filters. Colour, size and price are toggle buttons; options in a group are alternatives, groups narrow each other. Price bands are derived once from the whole catalogue (thirds by count, edges rounded down to $10): under $120, $120 to $179, $180 and over; each page shows only the bands that hold its products (Loafer and Cork have one). Every product comes in EU 40 to 46, so the size filter never narrows the list with the current data. The inline filter groups start at 1024 px; below that (phones and tablets) the Filter button opens the bottom sheet, whose choices are a draft until "Show N shoes". The view lives in the URL (`colour`, `size`, `price`, `sort`) via `history.replaceState`. Without JavaScript all products are listed in Featured order and the controls are hidden (`[data-js-only]` plus a `<noscript>` style in the layout).
- 2026-12-12 (Phase 2): page-change wipe built on public APIs, so no fallback was needed. `TransitionLink` renders the normal `next/link` (prefetching unchanged) and acts only in Link's `onNavigate` (client-side, same-origin navigations; Next skips it for modifier-clicks, new tabs and downloads). For hash links, the current page, reduced motion or no mounted wipe it does nothing. Otherwise it cancels Link's navigation; `PageWipe` (layout) covers in 225 ms, runs `router.push`/`replace` with the same scroll option, and uncovers in 225 ms once the pathname has changed (Web Animations API, motion tokens, no GSAP in the layout). A 1.5 s failsafe (`motionLimits.wipeFailsafeMs`) removes the panel whatever happens; the panel never takes pointer events. Back and forward navigate without a wipe. After any page change, focus moves to the main `h1` (or `main`).
- 2026-12-12 (Phase 2): First Load JS, measured as the JS files each page's HTML references, gzip as served by `next start` (Next 16 no longer prints sizes in the build output). `/collections/court`: 236.2 kB gzip (727.9 kB raw, 8 files), up from 179.9 kB on `main`, where it was the temporary page (+56.3 kB). Of that, 51.1 kB is the GSAP and ScrollTrigger chunk the home page already loads (cached when arriving from home), and 5.7 kB is the collection code (header, toolbar, filters, sheet, grid). The wipe and `TransitionLink` add about 0.7 kB to every page (`/products/ashby` 179.9 to 180.6 kB; `/` 234.1 to 235.5 kB).

- 2026-12-12 (Phase 2 close-out): home hero layout shift at 320 fixed. The cause was the hero pills, not the headline: in Instrument Sans "Shop Court" and "Size guide" were 0.4 px too wide for one row at 320 (264.4 px in 264 px), so they wrapped as the web font arrived and the hero grew 8 px. Below 360 px they use 20 px side padding. The headline is also split into words only after `document.fonts.ready` (at most 600 ms), as on the collection header, which removed the headline-word shift at 1440. Measured on / in a production build, Chrome, cache disabled, Slow 4G (562.5 ms RTT, 1.44 Mbit/s down, 675 kbit/s up), load plus a full scroll, five runs per size: 320x640 CLS 0 (5 of 5), 390x844 CLS 0 (5 of 5), 1440x900 CLS 0.0000672 (5 of 5; the desktop nav only). Before the fix, 320x640 measured 0.0132.
- 2026-12-12 (Phase 2 close-out): filtered and sorted collection URLs. The head script sets `data-view-pending` on `<html>` before first paint when a `/collections/<handle>` URL carries `colour`, `size`, `price` or `sort`; the browser (toolbar, count, chips, grid) is hidden with `visibility` until the layout effect that applies the URL state, with a 600 ms failsafe in the head script. Hydration usually comes after 600 ms (1 to 3 s on Slow 4G, 1 to 2 s even on localhost), so the switch itself was made shift-free: the Filter count is a corner badge (like the bag count) instead of an inline badge that widened the button and wrapped the sort at 390 (CLS 0.047 before). Measured at 390x844, five runs each, unthrottled and Slow 4G: `/collections/all?colour=espresso`, `/collections/loafer?sort=price-desc` and an all-invalid query all 0. Known limit: under reduced motion the cards are not pre-hidden, so when the script arrives after 600 ms a sorted URL reorders visible cards (0.054 at 390).
- 2026-12-12 (Phase 2 close-out): sample stock. 16 of 126 variants sold out, written per product as `soldOut` in `src/data/products.ts` (rules in PLACEHOLDERS.md, checked by `tests/e2e/data.spec.ts`). The size filter matches a product when a variant in that size is for sale, in a selected colour if a colour filter is on. This replaces "the size filter never narrows the list" above.
- 2026-12-12 (Phase 2 close-out): grid rows no longer stretch while the grid holds its previous height after a filter change (`align-content: start`). Stretched rows moved the cards up on release, a layout shift whenever the release timer fired after the 500 ms input window (flaky test, 1 in 15 runs).
- 2026-12-12 (Phase 2 close-out): merged into `main` by fast-forward after lint, typecheck, check:tokens, check:images and build, and two full Playwright production runs (133 passed and 3 dev-only skipped in each, none failed). Rollback commit: 82ceb12 (Phase 1 close-out).

- 2026-12-12 (workflow): fast workflow (CLAUDE.md, "Fast workflow"). Tests tagged and run in layers: `test:smoke` (22 `@smoke` tests), `test:area -- <area>`, `test:full` (once before a merge); Playwright fully parallel on half the CPU cores (2 of 4 here), one build and one server per run; fixed sleeps replaced by condition waits where one works. Screenshots and videos moved out of the test runs into opt-in `npm run shots -- phase-N` (at most 6, own phase folder, video only with `--video`). Throttled layout shift (`measure:cls`, 3 runs per size) and bundle size (`measure:bundle`) only when the rules say so; post-merge check is `verify:prod` (HTTP checks plus one axe and overflow run), not the full suite on production. Times on this machine: smoke checks 106 s serial before, 60 s now (64 s wall with the server start); full suite 7.6 to 9.8 min before, 3.8 min now (no screenshots or videos in it).

- 2026-12-13 (Phase 3): product data. `fit` per product matches the fit notes: Merrow and Marlo -1 (runs small or narrow), Soren 1 (runs large), the others 0. `details` are short construction facts from the brief's build text; `careNote` is the product's existing sole, panel or footbed care line (no new claims). The fit scale reads "Runs small, True to size, Runs large"; its text line uses the fit note (and the scale label when the note does not start with it).
- 2026-12-13 (Phase 3): load motion is CSS only (no GSAP on product pages): the gallery slides 48 px (new token `--motion-distance-slide`), the title, price and material rise with the stagger token. The price is fully shown by 740 ms and visible from the first frames (opacity rising), within rule 2.
- 2026-12-13 (Phase 3): one scroll-snap track for the gallery at every width; phones swipe it with dots, desktop drives it from the thumbnail rail. Every colour's image sits in each frame as a layer, so a colour change is a pure 320 ms crossfade; a valid `?colour=` is applied before first paint by an inline script right after the gallery (no first-colour flash), and an invalid one is removed from the address. The detail view is per colour (each colour has its own detail file name), which settles the PLACEHOLDERS question.
- 2026-12-13 (Phase 3): the lightbox also opens on a mouse click and on Enter, not only on touch, so keyboard and desktop users can reach the full-screen view; hover zoom stays the pointer-device behaviour. It opens at 2x with drag to pan (pointer events, no pinch).
- 2026-12-13 (Phase 3): sizes are native radios in a labelled radio group (arrow keys skip sold-out sizes). "Select a size" scrolls the picker to the centre, fades a cognac ring twice (opacity), focuses the first size for sale and announces "Choose a size to continue".
- 2026-12-13 (Phase 3): cart lines now hold `variantId`, `handle`, `colour`, `size`, `quantity` and `unitPrice` (`handle` added for Phase 4's cart). Older line shapes fail validation and read as an empty bag (nothing could add lines before Phase 3). After an add the header comes back into view and the badge bounces (header change; throttled layout shift re-measured, see below).
- 2026-12-13 (Phase 3): the sticky bar uses a per-frame passive scroll check, not an IntersectionObserver: a jump from below the screen to above it never changes the intersection. It shows only once the main button has left through the top. The body has permanent bottom room for it below 1024 px (no shift when it appears) and `scroll-padding-block-end` while it shows. The safe-area inset is respected through `env()`; the viewport meta was not changed to `viewport-fit=cover`, so on iOS the inset is 0 and Safari keeps the bar above its own toolbar.
- 2026-12-13 (Phase 3): Details starts open; Materials, Care and Shipping and returns start closed. Closed panels hide only under `html.js`, so without JavaScript every panel is open. Without JavaScript the buying controls (swatches, sizes, size guide, add to bag, sticky bar, gallery dots and thumbnails) are hidden with `data-js-only`; name, price, details, all accordion text and the first colour's three images show.
- 2026-12-13 (Phase 3): layout shift. Under Slow 4G the breadcrumb's slash (6.2 px in Instrument Sans, 4 px in its fallback) moved the current crumb 2 to 4 px as the font swapped (0.00003 at 390, 0.00007 at 320); the separator now has a fixed 8 px box and the crumb links a 44 px minimum. `npm run measure:cls` (Slow 4G, cache off, 3 runs): `/`, `/products/ashby`, `/products/soren` 0 at 320 and 390, 0.0000672 at 1440 (the desktop nav, as before).

- 2026-12-13 (Phase 3 close-out): fit lines state the fit once. Marlo read "Runs small. Runs narrow, size up for wide feet." and Soren "Runs large. Runs slightly large, size down if between sizes.". The two notes are now two sentences, "Runs narrow. Size up for wide feet." and "Runs slightly large. Size down if between sizes." (product data, size guide drawer and size hint), and the fit line uses a note on its own when it starts with "Runs"; otherwise the scale label goes first ("Runs small. Size up if between sizes." for Merrow). Scale markers unchanged (Marlo on "Runs small", Soren on "Runs large"). The brief keeps the older comma wording for these two notes. New test "fit lines state the fit once".
- 2026-12-13 (Phase 3 close-out): merged into `main` by fast-forward after lint, typecheck, check:tokens and build, and one full Playwright production run (157 passed, 3 dev-only skipped, none failed). Rollback commit: 52ac6ce (workflow: fast test layers).

## Open items

Seeded from the brief's "Open" table.

| Item | When it is settled | Status |
| --- | --- | --- |
| Exact serif and sans pairing | Phase 0, from three rendered pairings | Settled: B (Newsreader and Instrument Sans), chosen December 2026. |
| GSAP licence terms and a final check on smooth-scroll use | Before the Phase 1 install | Settled: free use permitted (Standard "no charge" licence, plugins included); no smooth-scroll library in Phase 1. |
| Repo name and Vercel project name | Phase 0 | Settled: repo `halden-store`; Vercel address https://halden-store-phi.vercel.app. |
| Image generation tool and how the first Batch 1 images look | Before Phase 1 is reviewed | Open |
| Whether to add a journal page | After Phase 6 | Open |
