# Halden: working agreement for future sessions

Halden is an invented men's footwear brand: mature casual suede shoes in warm neutrals, built as a custom Next.js concept store that shows animation craft and real store design. It is a separate repo from the Ecom Elevate portfolio. The source of truth is `docs/halden-brief.md`; when this file and the brief disagree, the brief wins and this file gets fixed.

Read `AGENTS.md` too: it is written by Next.js and points to the docs bundled in `node_modules/next/dist/docs/` for this version (Next 16). Check those before using a Next API from memory.

Companion docs: `DESIGN.md` (tokens, type, shape, components, voice), `MOTION.md` (motion layers, tokens, choreography, rules), `BUILD-PLAN.md` (phases, decisions, open items), `PLACEHOLDERS.md` (what is not final yet).

## Stack

- Next.js 16 (App Router, `src/`, alias `@/`), React 19, TypeScript strict.
- CSS Modules only. No Tailwind, no UI library, no CSS-in-JS.
- Fonts via `next/font` (self-hosted), chosen in one place: `src/styles/fonts.ts`. Two families: Plus Jakarta Sans for all text, Cormorant Garamond 500 for the HALDEN wordmark only.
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
| `npm run generate:brand` | Draws the app icons, the manifest and the share image into `src/app/` (needs a build: it reads the built fonts). |
| `npm run generate:hero` | Writes the fixed WebP sizes of the hero shoe into `public/hero/`. Run it when the hero image changes. |
| `npm run sample:swatches` | Prints the colour-dot tokens sampled from the side photos. |
| `npm run test:smoke` | Playwright `@smoke` tests on the existing production build (run `npm run build` first; target under 3 minutes): axe at 390 and 1440 and overflow at 320 and 390 on `/`, `/collections/all` and `/products/ashby` (plus load and axe on `/about` and `/size-guide`), layout shift on `/`, console errors, noindex header and robots.txt, `/dev/*` 404. |
| `npm run test:area -- <area>` | Only the specs for one area: `home`, `collections`, `product`, `cart`, `reviews`, `pages`, `shell`, `data` (a file in `tests/e2e/`), a path, or a tag such as `@smoke`. |
| `npm run test:full` | Every Playwright test in `tests/e2e/` (axe, overflow, layout shift, console, reduced motion, no-JS, filters, wipe, robots, 404s). Once before a merge. |
| `npm run shots -- phase-N[a] [--video]` | Opt-in screenshots: at most 6 (the pages in `tests/shots/shots.ts` at 390 and 1440) into `docs/screenshots/phase-N/`; videos only with `--video` (needs `npx playwright install ffmpeg` once). Refuses a phase already ticked in BUILD-PLAN.md. |
| `npm run measure:cls -- [path ...]` | Layout shift under Slow 4G, cache off, 3 runs at 320, 390 and 1440 (starts and stops its own server). Only when the Fast workflow says so. |
| `npm run measure:bundle -- [path ...]` | First Load JS per page, gzip as served (own server). Only when the Fast workflow says so. |
| `npm run verify:prod -- [path[=Key text] ...]` | After a merge: HTTP checks on production (status, key text, noindex header and meta, links, robots.txt, `/dev/*` 404) plus one axe and overflow run on `/` and the pages given. Checks the public address (`SITE_URL`) unless `BASE_URL` (or `--url`) names another. |
| `npm run test:e2e:dev` | Playwright against `next dev`: console errors, `/dev/*` pages render. |

All test scripts serve the existing production build with one `next start` for the whole run, in parallel on about half the CPU cores. Run order per part and before a merge: see "Fast workflow".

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
- Nothing loops forever or runs by itself for more than 5 s; no pause control (Phase 7b step 5). Keep entrances, scroll-driven motion, desktop pointer tilt, hover.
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
- Every page has real metadata (title, description) through `pageMetadata()`, which also sets the canonical link, og:url and the share image. A page that writes its own `openGraph` or `twitter` loses the inherited image.
- The public address is `SITE_URL` in `src/lib/site-url.ts` (https://halden.ecomelevatehq.com, override with the `SITE_URL` environment variable at build time). Never hard-code the domain elsewhere in code, tests or scripts. The vercel.app address keeps working, with no redirect.
- No review, rating or product structured data. No analytics.

## Standard workflow rules

1. One branch per phase (`phase-N/<name>`), never merged until the owner says "merge".
2. Merge by fast-forward only. No force-push.
3. After a merge, verify production against a copy saved before the merge (`npm run verify:prod`, see "Fast workflow"), and name the rollback commit.
4. No new dependencies without a stated reason (GSAP is the planned exception, after its licence check).
5. No local Lighthouse. PageSpeed Insights on production only.
6. axe finds 0 violations.
7. No horizontal overflow at 320, 390, 768 and 1440.
8. Layout shift 0.
9. Stop every server or browser you started and confirm no process is left.
10. Reports list what was chosen differently and what could not be verified.

## Fast workflow

Goal: a phase's checks take less than half the time they used to, with every real safety check kept.

Tests
- While developing, run only the tests for the area changed: `npm run test:area -- <area>` (the owner or the prompt names the area).
- Run `lint`, `typecheck` and `build` once per part, not repeatedly. `check:tokens` once per part when CSS or motion changed. Tests always reuse that one build.
- `npm run test:smoke` is the quick gate (under 3 minutes) after a part.
- `npm run test:full` runs ONCE, before a merge. Never twice, never per part.
- Flaky test: rerun that single test up to twice and report it. Fix the cause only if it reproduces.
- Screenshots and videos are never part of a test run. `npm run shots -- phase-N` only when asked: at most 6 key screenshots at 390 and 1440 into that phase's own folder, no video unless the prompt asks (`--video`). Earlier phases' folders are never overwritten.
- New tests use condition waits (`expect`, `expect.poll`, `waitForAnimations`, `waitForReveals`, `nextFrames` in `tests/e2e/helpers.ts`), not fixed sleeps. Fixed waits stay only for measurement windows, sampling, or checks that nothing happens.
- Tag new tests that belong in the quick gate with `{ tag: "@smoke" }`.

Measurements
- Layout shift under network throttling (`npm run measure:cls`, 3 runs per size): only when a change touches fonts, the hero, the header or layout components.
- Bundle size (`npm run measure:bundle`): only when a dependency or a large component is added.
- Do not re-measure otherwise. Never run a measurement that is not asked for or listed here.

After a merge
- Verify with `npm run verify:prod -- <pages the phase changed, with key text>`: command-line requests (status codes, headers, key text, link checks) plus ONE axe and overflow run on `/` and those pages. Not the full suite on production. Save the pre-merge copy and name the rollback commit as before.

Docs
- After a phase, update BUILD-PLAN.md (tick, decisions log, temporary routes). Update MOTION.md, DESIGN.md or PLACEHOLDERS.md only when their content actually changed.

Reports
- Short: commit hashes, one line per part, checks as pass or fail, decisions made differently, what could not be verified. No long tables unless a number matters. Do not restate the prompt.

## Where things live

- `src/styles/tokens.css`, `src/lib/motion.ts`, `src/lib/contrast.ts`: tokens and rules.
- `src/styles/fonts.ts`: the one place the fonts are chosen (Plus Jakarta Sans, variable, for everything; Cormorant Garamond 500 for the wordmark only).
- `src/data/`: typed, Shopify-shaped catalogue (`collections.ts`, `products.ts`, `sizes.ts`, `store.ts`) and the sample reviews (`reviews.ts`). Types in `src/types/`.
- `src/lib/images.ts`: `getProductImage(handle, colour, view)`; real file in `public/products/` wins, else `public/placeholders/`.
- `src/lib/hero-image.ts`: the hero shoe's fixed WebP sizes (no optimiser, no AVIF; BUILD-PLAN.md, Phase 8a). `src/lib/metadata.ts`: `pageMetadata()`, use it on every page so title, description and share tags match.
- `src/lib/reveal.ts`: IntersectionObserver reveals (used where GSAP is not loaded, e.g. the footer wordmark), `observePlayOnce` (play-once scenes, Phase 5 reviews), `useReducedMotion`, `prefersReducedMotion`.
- `src/lib/gsap.ts`, `src/lib/use-gsap-context.ts`, `src/lib/motion-reveal.tsx`: GSAP entry point, context hook, `Reveal` (left, right, up, none; once only). `src/lib/no-flash.ts`: the head script that adds `html.js` (4 s failsafe) and `html.js-scene` (pinned-story layout; removed only if the motion script never starts, 4 s after load; MOTION.md rule 11). No pause control: nothing loops or runs by itself for more than 5 s (MOTION.md rule 10).
- `src/lib/storage.ts`, `cart-store.ts`, `favourites-store.ts`, `recently-viewed-store.ts`: localStorage stores with in-memory fallback. `src/lib/product-view.ts`: the server-built product page view. `src/lib/cart.ts` (cart maths, catalogue check), `cart-catalogue.ts` (server-built compact catalogue), `cart-ui.ts` (drawer state, header hold, badge bump), `checkout.ts` and `checkout-store.ts` (steps, validation, sessionStorage only). `src/lib/reviews.ts` (review selectors, sort, filter, URL state, the sample label), `reviews-store.ts` (helpful votes and own sample reviews, sessionStorage only), `review-form.ts` (form rules), `size-calculator.ts` (foot length to EU size), `scroll-scene.ts` (rAF parallax, scroll-drawn line and the scroll-linked marquee slide, no GSAP). Page copy for About and the FAQ: `src/data/about.ts`, `faq.ts`.
- `src/components/`: `header/`, `footer/`, `home/`, `product/ProductCard`, `product-page/` (the product page, Phase 3), `cart/` (provider, drawer, lines, fly-to-cart, `/cart` view, Phase 4), `checkout/` (checkout and confirmation, Phase 4), `reviews/` (stars, summary, fit meter, list, form, Phase 5), `page/` (shared content-page parts: `PageIntro`, `WordReveal`, `RevealScope`, `ParallaxImage`, Phase 6a), `about/`, `size-guide/`, `faq/`, `contact/` (Phase 6a), `ui/PillLink`.
- `src/app/dev/*/page.dev.tsx`: development-only pages (enabled by `pageExtensions` under `next dev` only).
- `tests/e2e/`: Playwright specs (`@smoke` tags mark the quick gate); `tests/shots/`: opt-in screenshots (`npm run shots`); `tests/verify/`: the post-merge browser check. `scripts/`: test-area, shots, measure-cls, measure-bundle, verify-production (`scripts/lib/prod-server.mjs` starts and stops their server). `docs/screenshots/`: review screenshots per phase.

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
