# Halden build plan

From `docs/halden-brief.md`. The build runs in 9 phases, each on its own branch with a Vercel preview the owner checks on a phone before saying "merge". Working rules are in `CLAUDE.md`.

## Phases

- [x] **0. Foundations**: new repo, Next.js and TypeScript, design tokens, motion.ts, handoff docs (CLAUDE.md, DESIGN.md, MOTION.md, BUILD-PLAN.md), typed product data for all 8 products with placeholder images, Vercel deploy, noindex.
  - Owner checks: the public link opens with no password in a private tab.
  - Needs from owner: create the empty repo and connect Vercel.
- [ ] **1. Home**: full-screen hero with load and scroll motion, glass chips, collections bento with side-in tiles, new arrivals row, marquee, footer wordmark, header behaviour.
  - Owner checks: hero fills the first screen, tiles slide from the sides, scrolling stays smooth.
  - Needs: Batch 1 images (can arrive later).
- [ ] **2. Collections**: collection pages, product card system, side-in grid, filters, sort, mobile filter sheet, page-change wipe.
  - Owner checks: filters and sorting, cards animate once, wipe feels quick.
  - Needs: none.
- [ ] **3. Product page**: gallery with zoom, colour dots, size picker, size guide, fit note, materials and care, sticky buy bar.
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

## Temporary routes to replace

Added in Phase 1 so no link on the site 404s. Each is a branded "This page is being built" page (`src/components/coming-soon/ComingSoon.tsx`) with a link home, real title and description, noindex, and status 200. Replace each in the phase named, then delete its row.

| Route | File | Replaced in |
| --- | --- | --- |
| `/collections/[handle]` (court, loafer, cork; others 404) | `src/app/collections/[handle]/page.tsx` | Phase 2. Collections |
| `/products/[handle]` (the 8 products; others 404) | `src/app/products/[handle]/page.tsx` | Phase 3. Product page |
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

## Open items

Seeded from the brief's "Open" table.

| Item | When it is settled | Status |
| --- | --- | --- |
| Exact serif and sans pairing | Phase 0, from three rendered pairings | Settled: B (Newsreader and Instrument Sans), chosen December 2026. |
| GSAP licence terms and a final check on smooth-scroll use | Before the Phase 1 install | Open |
| Repo name and Vercel project name | Phase 0 | Settled: repo `halden-store`; Vercel address https://halden-store-phi.vercel.app. |
| Image generation tool and how the first Batch 1 images look | Before Phase 1 is reviewed | Open |
| Whether to add a journal page | After Phase 6 | Open |
