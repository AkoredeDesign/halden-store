# Halden concept store

Halden is an invented men's footwear brand: mature casual suede shoes in warm neutrals. This repo is its custom Next.js store, built by Ecom Elevate to show design and animation craft alongside real store design.

> **Concept store by Ecom Elevate. No real orders.** Halden is not a real brand and this is not a real shop. No real orders are taken and no payment is collected. Reviews are sample content. All names are invented; no real brand names, logos or photos are used. The site is set to noindex.

**Bag and checkout:** the bag is kept in this browser's localStorage (product, colour, size and quantity only). The three-step checkout has no payment step and no card fields. Contact and delivery details are kept in the tab's sessionStorage only, so a refresh keeps them; they are cleared when the concept order is placed, and the browser drops them when the tab closes. "Place concept order" saves a sample confirmation in the same sessionStorage and empties the bag. Nothing is sent anywhere: no request, no order system, no payment.

**Sample reviews:** every product page shows invented sample reviews, labelled "Sample reviews, concept store" (no review or rating markup). The "Write a sample review" form checks its fields in the browser and shows the review at the top of the list in that tab only; it is kept in the tab's sessionStorage, never sent anywhere (no request, no localStorage, no cookie) and never changes the averages. "Helpful" votes work the same way, once per tab.

**Favourites:** the heart on product cards and product pages saves the product handle and the colour showing, in this browser's localStorage only. The /favourites page reads that list. Nothing is sent anywhere: no request, no account, no cookie.

**Search:** the search overlay loads the product list from this site once, the first time it is needed, and searches it in the browser; what you type is never sent. The /search page reads the query from its own address on your visit. Recent searches (at most five) are kept in the tab's sessionStorage only.

**Newsletter form:** the footer sign-up checks the email address in the browser and shows an inline thank-you. Nothing is sent and nothing is stored (no request, no localStorage, no cookie).

## Stack

Next.js 16 (App Router), React 19, TypeScript (strict), CSS Modules. Fonts self-hosted with `next/font`. No UI library, no Tailwind, no CSS-in-JS. Product data is typed and shaped like Shopify products and variants.

## Run it

Requires Node 22.18 or newer.

```bash
npm install
npm run dev          # http://localhost:3000
```

Development-only pages: `/dev/tokens` (design tokens) and `/dev/fonts` (font pairings). Both are 404 in production.

```bash
npm run build && npm run start   # production build and server
```

## Checks

```bash
npm run lint
npm run typecheck
npm run check:tokens   # no raw colours, durations or easings outside the token files; contrast rules
npm run check:images   # which brief images exist (informational)
npm run build          # once; the tests reuse this build
npm run test:smoke     # quick gate (under 3 minutes)
npm run test:area -- collections   # one area while developing
npm run test:full      # everything, once before a merge
npm run test:e2e:dev   # Playwright against the dev server
```

## Preparing images

Put source photos in `image-source/` (git-ignored), named exactly as the site expects, in lower case, as png, jpg, jpeg or webp:

- `image-source/<product>-<colour>-<view>.<ext>` (or under `image-source/products/`), view `side`, `pair`, `detail` or `hero`
- `image-source/collections/<handle>.<ext>`, handle `loafer`, `court`, `cork` or `all`
- `image-source/materials/<suede|stitching|sole>.<ext>`

One extension only: `ashby-stone-side.jpg`, not `ashby-stone-side.png.jpg` (the script reads everything before the last dot as the name, so a double extension is skipped). The hero is a product view, so it goes with the products, `image-source/ashby-stone-hero.png`, not in `collections/` (there it is skipped as an unknown collection). The hero must be a PNG or WebP with real transparency.

```bash
npm run images:prepare -- --dry-run   # prints the table, writes nothing
npm run images:prepare                # writes WebP to public/products, public/collections, public/materials
```

The script never writes to `image-source/`. It prints one row per file (source size, scale, warnings, output size in kB) and the total. It exits with code 1 if any file was skipped or failed. Run `npm run dev` or `npm run build` afterwards to refresh the image list. Rules and warnings: `docs/image-recon.md`, section 10.

## Third-party notices

GSAP 3.15.1 with ScrollTrigger (animation), used under GreenSock's Standard "no charge" licence (https://gsap.com/standard-license): free use on any website, plugins included; it excludes building no-code visual animation tools that compete with Webflow. The production minifier drops GSAP's banner comment, so the notice is kept in `public/third-party-licenses.txt` (served at `/third-party-licenses.txt`).

## Docs

- `docs/halden-brief.md`: the brief (source of truth).
- `CLAUDE.md`: working agreement and rules.
- `DESIGN.md`, `MOTION.md`: design system and motion spec.
- `BUILD-PLAN.md`: phases, decisions, open items.
- `PLACEHOLDERS.md`: what is not final yet.
