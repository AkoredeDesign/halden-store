# Halden

Halden is a concept store for an invented men's footwear brand: suede court shoes, loafers and cork-footbed sandals in warm neutral colours. It was built by Ecom Elevate to show store design and motion on a working storefront.

> **Concept store by Ecom Elevate. No real orders.** The brand, the shoes, the prices, the stock and the reviews are invented. The bag and the checkout work, but no payment is taken and nothing is sent. The whole site is set to noindex.

**Live:** https://halden.ecomelevatehq.com (fallback: https://halden-store-phi.vercel.app)

| Home, desktop | Home, phone | Product page, phone |
| --- | --- | --- |
| <img src="docs/screenshots/phase-7b-4/home-hero-desktop-1440.png" alt="Home page at 1440 px: the Ashby shoe in front of a large HALDEN wordmark" width="520"> | <img src="docs/screenshots/phase-8/home-hero-390.png" alt="Home page at 390 px" width="180"> | <img src="docs/screenshots/phase-8/product-390.png" alt="Ashby product page at 390 px" width="180"> |

## What is in it

- Home, three collections and "All shoes" with filters and sort, eight product pages, search, favourites, bag, a three-step checkout, about, size guide, care, FAQ and the legal pages.
- 8 products, 18 colourways and 126 variants, typed and shaped like Shopify products.
- Everything a visitor does stays in the browser. The bag, favourites and recently viewed shoes are in localStorage; checkout drafts, recent searches, "Helpful" votes and reviews they write are in the tab's sessionStorage. The one exception is the search results page, whose query is part of its address. There are no cookies, accounts or analytics.
- Reviews are sample content, labelled as such, with no review or rating markup.

## Stack

Next.js 16 (App Router, Cache Components), React 19, TypeScript in strict mode, CSS Modules and GSAP with ScrollTrigger. Fonts are self-hosted through `next/font`. There is no UI library, Tailwind or CSS-in-JS. Tests use Playwright and axe.

## Run it

Needs Node 22.18 or newer. The tests use an installed Google Chrome.

```bash
npm install
npm run dev                      # http://localhost:3000
npm run build && npm run start   # production build and server
```

`/dev/tokens` (design tokens) and `/dev/fonts` (font comparisons) exist only under `npm run dev`.

## Design and motion decisions

- **The shoes carry the colour.** The palette is oatmeal, sand, stone, cork and espresso, with one accent, cognac. There is one light theme.
- **Every value is a token.** Colours, sizes and timings live in `src/styles/tokens.css` and `src/lib/motion.ts`; `npm run check:tokens` fails on a raw value elsewhere and on a broken contrast rule.
- **Two typefaces.** Plus Jakarta Sans for all text, Cormorant Garamond for the wordmark only.
- **Each animation has one job.** It belongs to a signature, structural, feedback or ambient layer, and only transform and opacity move. Nothing runs by itself for more than five seconds.
- **The page never waits for motion.** The hero shoe is never faded in, and an animation may hold back the price, size picker or buy button for at most 600 ms.
- **Nothing is hidden without JavaScript or with reduced motion.** Reveals are added by script, and reduced motion shows everything at once.
- **Space is reserved for whatever moves**, with a layout shift target of 0.
- **Colour dots come from the photos.** Each dot is the median suede colour of that shoe's side view.

## Image pipeline

Source photos go in `image-source/`, which is not in git, so a fresh clone has the prepared images but not the originals.

| Source | Name |
| --- | --- |
| Product | `<product>-<colour>-<view>.<ext>`, view `side`, `pair`, `detail` or `hero` |
| Collection | `collections/<court, loafer, cork or all>.<ext>` |
| Material | `materials/<suede, stitching or sole>.<ext>` |

Names are lower case, as png, jpg, jpeg or webp. The hero needs real transparency.

```bash
npm run images:prepare -- --dry-run   # prints the report, writes nothing
npm run images:prepare                # writes WebP files into public/
npm run generate:hero                 # fixed sizes of the hero shoe
npm run sample:swatches               # prints the colour-dot tokens
npm run generate:brand                # icons and share image (needs a build first)
```

`images:prepare` scales and centres each shoe on a common canvas, reports problems and never writes to `image-source/`. `npm run dev` and `npm run build` then pick up the new files. At request time Next.js serves AVIF, or WebP where AVIF is not supported; the hero is always WebP. The full rules are in `docs/image-recon.md`.

## Tests and checks

```bash
npm run lint
npm run typecheck
npm run check:tokens              # tokens, motion parity, contrast
npm run check:images              # which expected images exist
npm run build                     # the tests below reuse this build
npm run test:smoke                # quick gate
npm run test:area -- collections  # one area
npm run test:full                 # everything, before a merge
npm run measure:cls -- /          # layout shift on a slow connection
```

## Licences

- **GSAP 3.15.1 and ScrollTrigger:** GreenSock's standard "no charge" licence (https://gsap.com/standard-license). It is free to use on websites, and excludes tools that compete with Webflow's visual animation builder.
- **Social icons:** Simple Icons, CC0 1.0. The marks remain trademarks of their owners.
- **Fonts:** Plus Jakarta Sans and Cormorant Garamond, SIL Open Font License 1.1.

The full notices are in [`public/third-party-licenses.txt`](public/third-party-licenses.txt).

## Documents

`docs/halden-brief.md` is the brief. `DESIGN.md` and `MOTION.md` hold the design system and the motion rules, `BUILD-PLAN.md` the phases and decisions, and `PLACEHOLDERS.md` what is sample content or not final.
