# Halden: working agreement for future sessions

Halden is an invented men's footwear brand: mature casual suede shoes in warm neutrals, built as a custom Next.js concept store that shows animation craft and real store design. It is a separate repo from the Ecom Elevate portfolio. The source of truth is `docs/halden-brief.md`; when this file and the brief disagree, the brief wins and this file gets fixed.

Read `AGENTS.md` too: it is written by Next.js and points to the docs bundled in `node_modules/next/dist/docs/` for this version (Next 16). Check those before using a Next API from memory.

Companion docs: `DESIGN.md` (tokens, type, shape, components, voice), `MOTION.md` (motion layers, tokens, choreography, rules), `BUILD-PLAN.md` (phases, decisions, open items), `PLACEHOLDERS.md` (what is not final yet).

## Stack

- Next.js 16 (App Router, `src/`, alias `@/`), React 19, TypeScript strict.
- CSS Modules only. No Tailwind, no UI library, no CSS-in-JS.
- Fonts via `next/font` (self-hosted), chosen in one place: `src/styles/fonts.ts`.
- Runtime dependencies: `next`, `react`, `react-dom`, and `gsap` (with ScrollTrigger; Standard "no charge" licence checked in Phase 1). Import GSAP only through `src/lib/gsap.ts`, only in client components of pages that need scroll or sequence scenes; never in server components, the header or the footer.
- Dev tooling: ESLint, Playwright with `@axe-core/playwright` (runs on the installed Google Chrome, no browser download).
- Scripts run on Node 22.18+ (native TypeScript stripping; `scripts/lib/register-ts.mjs` adds the `@/` alias).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (refreshes the image list first). `/dev/tokens` and `/dev/fonts` exist only here. |
| `npm run build` / `npm run start` | Production build and server (build refreshes the image list first). |
| `npm run lint` | ESLint. |
| `npm run typecheck` | `next typegen` then `tsc --noEmit`. |
| `npm run check:tokens` | Fails on raw colours, durations or easings outside the token files, raw palette use in components, motion drift between `tokens.css` and `motion.ts`, and contrast rule breaks. |
| `npm run check:images` | Lists Batch 1 and Batch 2 images as present or missing. Informational, never fails. |
| `npm run generate:placeholders` | Rewrites the SVG placeholders in `public/placeholders/`. |
| `npm run test:e2e` | Playwright against `next start` (run `npm run build` first): axe, overflow, layout shift, console, reduced motion, no-JS, hero height, header, menu, robots, dev-route 404s, screenshots and videos (`docs/screenshots/phase-N/`). Videos need Playwright's ffmpeg once: `npx playwright install ffmpeg` (no browser download). |
| `npm run test:e2e:dev` | Playwright against `next dev`: console errors, `/dev/fonts` screenshots. |

Run before every commit: `lint`, `typecheck`, `check:tokens`, `build`, then `test:e2e`.

## Token rules

- Every colour, size, radius, shadow, z-index and timing is a token in `src/styles/tokens.css`. Components use **semantic** tokens only (`--color-page`, `--color-surface`, `--color-text`, `--color-accent`, `--radius-card`, ...). Raw `--palette-*` values stay in `tokens.css` (the `/dev` pages may show them).
- Raw hex, `rgb()`, `hsl()`, named colours, `ms`/`s` durations, `cubic-bezier()` and easing keywords are allowed only in `src/styles/tokens.css` and `src/lib/motion.ts`. `check:tokens` enforces this.
- Motion tokens exist twice with identical names and values: `tokens.css` (CSS) and `src/lib/motion.ts` (script). Change both; the check fails on drift.
- Contrast rules live in `src/lib/contrast.ts`. Cognac on sand (3.9:1) is for large text, icons and button fills only, never small body text.
- Light theme only. No dark mode, no theme toggle.
- Spacing on the 4 px scale, content width 1280 px (`--container-width`), tap targets at least 44 px.

## Motion rules (summary; full text in MOTION.md)

- Every animation belongs to exactly one layer: signature, structural, feedback or ambient, and has a job.
- Reveals play once. Price, size picker and buy button are never hidden longer than 600 ms.
- Animate transform and opacity only. The hero image is never faded in from zero opacity.
- Reserve space for everything that moves: layout shift 0.
- Reduced motion: no parallax, no pinning, no flying image, no sequences; nothing is hidden, everything is visible at once (Phase 1 change from the 150 ms fade, see MOTION.md).
- No JavaScript: all content visible; reveal state is added by script (`src/lib/reveal.ts`).
- Phones: no pointer tilt, parallax capped at 24 px, native scrolling, pinned section only above 600 px viewport height.
- Hold 60 fps on a mid-range Android phone, or simplify the scene.
- All values from `motion.ts` / motion tokens. No magic numbers.

## Voice

Calm and exact. Short sentences, material and fit facts instead of hype. No superlatives, no urgency tricks, no invented customer claims. Sentence case headings.

## Concept-store rules

1. A small notice, "Concept store by Ecom Elevate. No real orders.", sits in the footer, the phone menu and the last checkout step (`CONCEPT_NOTICE` in `src/data/store.ts`).
2. Cart and checkout work, but no payment is taken.
3. Reviews are fully built and labelled "Sample reviews, concept store". No real faces or names; avatars are illustrated initials.
4. No review or rating structured data, and the whole site is noindex.
5. No real brand names, logos or photos. "Halden" is only the brand wordmark, never a model name.

## SEO rules

- noindex, nofollow through the root metadata AND the `X-Robots-Tag` header in `next.config.ts`. Keep both.
- `robots.txt` must not disallow anything, so crawlers can read the noindex. No sitemap.
- Every page has real metadata (title, description).
- No review, rating or product structured data. No analytics.

## Standard workflow rules

1. One branch per phase (`phase-N/<name>`), never merged until the owner says "merge".
2. Merge by fast-forward only. No force-push.
3. After a merge, verify production from the command line against a copy saved before the merge, and name the rollback commit.
4. No new dependencies without a stated reason (GSAP is the planned exception, after its licence check).
5. No local Lighthouse. PageSpeed Insights on production only.
6. axe finds 0 violations.
7. No horizontal overflow at 320, 390, 768 and 1440.
8. Layout shift 0.
9. Stop every server or browser you started and confirm no process is left.
10. Reports list what was chosen differently and what could not be verified.

## Where things live

- `src/styles/tokens.css`, `src/lib/motion.ts`, `src/lib/contrast.ts`: tokens and rules.
- `src/styles/fonts.ts`: the one-line font pairing switch (`./fonts/pairing-a|b|c`).
- `src/data/`: typed, Shopify-shaped catalogue (`collections.ts`, `products.ts`, `sizes.ts`, `store.ts`). Types in `src/types/`.
- `src/lib/images.ts`: `getProductImage(handle, colour, view)`; real file in `public/products/` wins, else `public/placeholders/`.
- `src/lib/reveal.ts`: IntersectionObserver reveals (used where GSAP is not loaded, e.g. the footer wordmark), `useReducedMotion`, `prefersReducedMotion`.
- `src/lib/gsap.ts`, `src/lib/use-gsap-context.ts`, `src/lib/motion-reveal.tsx`: GSAP entry point, context hook, `Reveal` (left, right, up, none; once only). `src/lib/no-flash.ts`: the head script that adds `html.js` (4 s failsafe). `src/lib/motion-pause.ts`: the shared pause-motion state.
- `src/lib/storage.ts`, `cart-store.ts`, `favourites-store.ts`: localStorage stores with in-memory fallback.
- `src/components/`: `header/`, `footer/`, `home/`, `product/ProductCard`, `ui/PillLink`, `coming-soon/` (temporary routes, listed in BUILD-PLAN.md).
- `src/app/dev/*/page.dev.tsx`: development-only pages (enabled by `pageExtensions` under `next dev` only).
- `tests/e2e/`: Playwright specs. `docs/screenshots/`: review screenshots per phase.

## Never do

- Never merge a phase branch before the owner says "merge", never force-push, never rewrite pushed history.
- Never add Tailwind, a UI kit, CSS-in-JS or a runtime dependency without a stated reason; never import `gsap` directly (use `src/lib/gsap.ts`).
- Never hard-code a colour, duration or easing in a component, or use a `--palette-*` token outside `tokens.css`.
- Never add dark mode or a theme toggle.
- Never animate width, height, top or left; never fade the hero image from zero opacity; never hide content without JavaScript.
- Never add review or rating structured data, a sitemap, analytics, or a `Disallow` in robots.txt; never remove the noindex.
- Never use real brand names, logos, photos or people; never use "Halden" as a model name.
- Never write hype, superlatives, urgency or invented customer claims.
- Never run Lighthouse locally.
- Never leave a dev server, production server or browser running at the end of a session.
