# Halden motion spec

From `docs/halden-brief.md`. Motion is obvious on every page and always has a reason.

## Layers

Every animation belongs to exactly one layer.

1. **Signature**: a few big, memorable moments per page (hero, materials story).
2. **Structural**: shows how the page is built (sections and grids entering, headings revealing).
3. **Feedback**: answers what the visitor just did (hover, tap, add to bag).
4. **Ambient**: small self-running cues that end on their own within 5 seconds (the hero scroll cue). Since Phase 7b step 5 nothing loops or runs by itself for longer: the marquee is scroll-linked (structural) and the hero float and shadow drift are gone. The brief says the same since step 6.

## Tokens

One shared timing file: `src/lib/motion.ts`, mirrored by name and value in `src/styles/tokens.css` (`npm run check:tokens` fails on drift).

| Token (CSS and motion.ts key) | Value | Use |
| --- | --- | --- |
| `--motion-duration-fast` | 180 ms | Taps, hovers, size picks |
| `--motion-duration-base` | 320 ms | Swatch crossfade, chips, buttons |
| `--motion-duration-slow` | 600 ms | Card and section reveals |
| `--motion-duration-hero-min` / `-max` | 900 to 1200 ms | Hero load sequence |
| `--motion-stagger-min` / `--motion-stagger` / `-max` | 60 / 70 / 80 ms | Between siblings (70 ms on the mobile product grid) |
| `--motion-duration-wipe` | 450 ms | Page change wipe |
| `--motion-duration-reduced` | 150 ms | Reveal fade under reduced motion |
| `--motion-distance-lift` | 6 px | Card and tile lift on hover or tap (Phase 1) |
| `--motion-distance-rise` | 24 px | Rise distance for "up" reveals and chips (Phase 1) |
| `--motion-distance-slide` | 48 px | Product gallery slide-in on load (Phase 3) |
| `--motion-ease-out` | cubic-bezier(0.22, 1, 0.36, 1) | Reveals, drawers |
| `--motion-ease-in-out` | cubic-bezier(0.65, 0, 0.35, 1) | Page wipes, pinned sections |
| `--motion-ease-linear` | linear | Reduced-motion fade, word hold |

In script, use `ms("--motion-duration-base")`, `seconds(...)` (GSAP: the one place ms become s), `px("--motion-distance-lift")`, `easing("--motion-ease-out")`, `bezierEase(...)` (the token curve as a GSAP ease, no CustomEase plugin) or `bezierPoints(...)` from `motion.ts`. Limits (600 ms max hidden, 24 px phone parallax, 600 px pin height, 4000 ms no-flash failsafe) are in `motionLimits`; media queries in `motionMedia`; Phase 1 scene values (scales, angles, percentages) in `motionScene`.

## Choreography by place

| Where | What moves | Layer |
| --- | --- | --- |
| Hero, load | "HALDEN" letters rise one by one from below their clip line; the shoe settles from a slightly larger scale and a bigger tilt; headline reveals word by word; buttons and collection links fade up (Phase 7b step 4: no veil or sentence; the panel is back in step 5 as a still surface) | Signature |
| Hero, scroll | Shoe rises and tilts while the giant word moves down (two speeds, parallax); scroll cue bobs until first scroll (below 1024 px) | Signature |
| Header | Transparent over hero, solid after; hides on scroll down, returns on scroll up | Structural |
| Collections (3 tiles) | Tiles slide in from their own side (about 12 percent of screen width plus fade); image inside drifts 8 percent against the scroll | Structural |
| Product grid | Mobile 2 columns: left column from the left, right column from the right, 70 ms stagger; desktop: rise with stagger. Once per card | Structural |
| New arrivals row | Swipe row with scroll-snap; the centred card scales 0.92 to 1; thin progress bar fills | Structural |
| Materials story | One pinned section: suede, stitching and sole panels slide sideways as you scroll down; the only pinned section on the site | Signature |
| Marquee | Row of materials (Suede, Cork, Gum sole, Leather lining, Brass buckle) that slides sideways with the page scroll only (Phase 7b step 5; was a looping ticker) | Structural |
| Card hover or tap | Lift 6 px, image tilts toward the pointer (desktop only), colour dot swaps the image with a 320 ms crossfade | Feedback |
| Page change | Sand panel wipes across in 450 ms, new page reveals its first section | Structural |
| Product gallery | Swipe with snap; cursor-follow zoom on desktop, tap to zoom on phones; thumbnails slide the active frame | Feedback |
| Size picker | Selected size pops (scale 0.96 to 1, 180 ms); fit hint fades in beneath | Feedback |
| Sticky buy bar (mobile) | Slides up after the main button leaves the screen | Feedback |
| Add to bag | Button morphs to a check; the shoe image flies to the bag icon; the badge bounces; the cart drawer slides in from the right | Feedback |
| Cart drawer | Backdrop fades; items stagger in; free-shipping bar fills with ease-out | Feedback |
| Reviews | Star bars fill and numbers count up on entry; review cards rise (built in Phase 5, see below) | Structural |
| Footer | Giant HALDEN wordmark reveals letter by letter | Signature |

## Rules

1. Every reveal plays once, the first time the element enters the screen, never on every scroll.
2. Price, size picker and the buy button are never hidden for more than 600 ms by an animation.
3. Animate transform and opacity only. Nothing animates width, height, top or left. Two named exceptions: the product page accordion panels animate their height (Phase 3; the "Write a sample review" panel, Phase 5, and the FAQ, Phase 6a, use the same pattern), and the confirmation tick is an SVG stroke draw (Phase 4); see "Built in Phase 3", "Built in Phase 4" and "Built in Phase 5".
4. The hero image (the largest paint on the page) is never faded in from zero opacity; it slides or scales only, so loading speed is not hurt.
5. Reserve space for everything that moves, so layout shift stays at 0.
6. Reduced motion: no parallax, no pinning, no flying image; reveals become a 150 ms fade.
7. No JavaScript: all content is visible; reveal classes are added by script.
8. Phones: no pointer tilt, parallax capped at 24 px, native scrolling (no smooth-scroll library), pinned section only on viewports taller than 600 px.
9. It must hold 60 fps on a mid-range Android phone. If a scene drops frames, it is simplified, not shipped.
10. Nothing loops forever or runs by itself for more than 5 seconds (Phase 7b step 5). Keep: one-time entrances, scroll-driven motion and parallax, pointer tilt on desktop, hover effects. Nothing auto-advances or auto-cycles; it follows scroll or a click instead. So there is no pause control. Checked by the home test "nothing loops": no CSS animation with infinite iterations, and animation frames stop once the page settles. One known exception that moves nothing: GSAP ScrollTrigger's own keep-alive (`_rafBugFix` in gsap 3.15.1, an empty requestAnimationFrame loop while ScrollTrigger is enabled, a repaint fix for Firefox) plus its 250 ms scroll check. They run on every page that loads GSAP and cannot be turned off without disabling every scroll scene; browsers pause them in background tabs.
11. A timed failsafe may only remove pre-hide states (opacity, transform, visibility), never change layout (Phase 7b step 7). On a slow network the scripts are often still loading when the 4 s no-flash failsafe fires; if that switched a layout (the pinned materials story falling back to stacked), the whole viewport shifted (0.825 at 320 on Slow 4G). Layout that needs the scene script keys on `html.js-scene` (`SCENE_CLASS`), which is removed only if the motion script has not started 4 s after window `load`, when every script has loaded or failed.

These rules are indexed in comments at the top of `src/lib/motion.ts` and `src/lib/reveal.ts`.

## Tools

- **GSAP 3.15.1 with ScrollTrigger** for the hero sequence, scroll scenes and parallax, and the GSAP `Reveal`. Licence checked in Phase 1: GreenSock's Standard "no charge" licence allows free use on any website, plugins included (see BUILD-PLAN.md decisions). Import only from `src/lib/gsap.ts`, only in client components of pages that need it. The header, footer and product card never load GSAP.
- **CSS transitions and IntersectionObserver** for simple reveals and feedback: `src/lib/reveal.ts` (`useReveal`, `useGroupReveal`, `observeReveals`, `useReducedMotion`, `prefersReducedMotion`) with the `[data-reveal]` states in `src/app/globals.css`. Stagger siblings with `--reveal-index` (delay = `--motion-stagger` x index).
- **No smooth-scroll library** (Phase 1 uses native scrolling everywhere). A desktop-only library stays possible later, only if it passes the checks in the phase plan. Never on phones.
- All values come from `motion.ts` and the motion tokens; no magic numbers in components.

## Built in Phase 1 (home page)

### Motion layer

- `src/lib/gsap.ts`: registers ScrollTrigger once on the client, sets token defaults (ease out, 600 ms), flags `window.__haldenMotionReady`.
- `src/lib/use-gsap-context.ts`: `useGsapContext(setup, deps, ref?)` runs setup inside a `gsap.context` scoped to the element and reverts everything on unmount.
- `src/lib/motion-reveal.tsx`: `Reveal` component and `useReveal` hook (`from`: left, right, up, none; `items` and `stagger`; `start`). ScrollTrigger `once: true`. Per-item direction with `data-motion-from`. When done, targets get `data-motion-done` and GSAP's inline styles are cleared.
- No-flash: `src/lib/no-flash.ts` is an inline head script that adds `html.js`. CSS hides `[data-motion-reveal]` and the hero pre-states only under `.js` AND `prefers-reduced-motion: no-preference`. If the motion script has not started within 4 s, the class is removed (only on pages that have motion targets). The script also adds `html.js-scene` for layout that needs the scene script (the pinned story); the 4 s failsafe leaves it, and it is removed only if the motion script has not started 4 s after window `load` (rule 11).
- No pause control (removed in Phase 7b step 5 with `src/lib/motion-pause.ts`): nothing loops or runs by itself for more than 5 seconds, so WCAG 2.2.2 needs none. See rule 10.

### Scenes, by layer

| Where | Layer | How |
| --- | --- | --- |
| Hero load (Phase 7b step 4): HALDEN letters rise one by one (110% from below the clip line, `--motion-stagger` 70 ms, hero-min 900 ms), the shoe settles from scale 1.06 and 8 deg more tilt (hero-min), headline word by word, buttons and collection links fade up | Signature | GSAP timeline, hero tokens (`motionScene.hero.shoeSettleScaleFrom`, `shoeSettleRotateDeg`). The shoe is scaled and rotated, never faded (LCP). Pre-hide values come from `motionScene` through custom properties, so CSS and GSAP share one source. The letters start only once the wordmark font (Cormorant Garamond 500, step 6) is ready, loaded by its own family and weight rather than waiting for every font (600 ms failsafe, `maxHiddenMs`) and stay `visibility: hidden` until then (`data-letters-ready`). The wordmark box width is computed from its size, not its letters, so the font swap moves nothing (layout shift 0). The panel veil and backdrop scale were removed with the panel in step 4 and stay removed now the panel is back (step 5: the panel does not move). |
| Hero scroll: shoe rises 64 px and tilts 4 deg (24 px on phones), wordmark moves down 96 px (24 px on phones) | Signature | ScrollTrigger scrub in `gsap.matchMedia`; phones capped by rule 8. |
| Hero pointer tilt | Feedback | Desktop fine pointer only, `gsap.quickTo`. |
| Scroll cue bob | Ambient | CSS, at most 4 bobs (4.8 s, under 5 s), stops on first scroll. |
| Header: transparent over hero, solid after, hides on scroll down | Structural | Passive scroll listener and CSS transitions (no GSAP). |
| Phone menu panel slides in | Feedback | CSS transform. |
| Collections tiles slide in from their own side (12 percent of viewport width) | Structural | `revealOnce` per tile; section clips overflow-x. |
| Tile image drift (8 percent of the frame) | Structural | ScrollTrigger scrub. |
| New arrivals: centred card 0.92 to 1, progress bar | Structural | Scroll listener with rAF (no GSAP); scaling below 1024 px only. |
| Card lift 6 px, colour crossfade 320 ms, pointer tilt | Feedback | CSS only (reusable in Phase 2). |
| Materials marquee | Structural | Phase 7b step 5: slides left 0.4 px per px scrolled while it crosses the screen (`useScrollSlide` in `src/lib/scroll-scene.ts`, `motionScene.marquee.scrollRatio`; rAF only on scroll, only while on screen; no GSAP). Never moves by itself. Each group is wider than the screen plus the longest slide. Still under reduced motion and without JavaScript. Until step 5: a 48 s CSS loop with a pause button. |
| Promise strip (Phase 7b): hairlines draw from the start edge, text fades up | Structural | Once on entry: rules scaleX 0 to 1 and `revealOnce` (up) on each item's text, both with the stagger token. Reduced motion and no JavaScript: drawn and visible at once. |
| Promise strip links underline | Feedback | Hover and focus: a hairline scaleX 0 to 1, fast token (as the header nav). |
| Section headings | Structural | GSAP `Reveal` (up, stagger). |
| Footer HALDEN letters | Signature | IntersectionObserver group reveal (`useGroupReveal`), CSS transitions, no GSAP. |

### What changed from the plan, and why

- **Reduced motion shows everything at once** instead of a 150 ms fade on entry (rule 6). The Phase 1 brief asks that, with reduced motion, every section and word is visible without scrolling or waiting; a fade on entry would still keep off-screen content hidden until scrolled to. Parallax, pinning and sequences are off as planned.
- **The hero "unmask" was a page-coloured veil that slid up** (transform), not a clip-path, because rule 3 allows transform and opacity only. Removed in Phase 7b step 4 with the hero panel.
- **Scroll cue** bobs at most 4 times (4 x 1200 ms) rather than indefinitely, so it never needs its own pause control (WCAG 2.2.2). It also stops on the first scroll.
- **The centred-card scale in New arrivals runs below 1024 px only.** On desktop four cards show side by side and none is centred.
- **The header uses no GSAP**, and neither do the footer and product card, so pages without scroll scenes do not load GSAP.
- **The footer wordmark uses the IntersectionObserver reveal**, because the footer is on every page.
- **Fonts used `display: optional`** in Phase 1 to keep layout shift at 0. Superseded in Phase 2 (see "Built in Phase 2").

## Built in Phase 2 (collection pages)

### Fonts and layout shift

- Fonts use `display: swap` again (owner's decision after the Slow 4G test; numbers in BUILD-PLAN.md). Preloading and next/font's size-matched fallback stay on. The layout shift budget is now: under 0.001 at 1440 (the desktop nav and headings move a few px as the web font arrives), exactly 0 at 390 and 320. Tests read the budget from `clsLimit` in `tests/e2e/helpers.ts`.
- Home hero, same approach as the collection header: the headline is split into words only after `document.fonts.ready` (at most 600 ms). Until then it is one hidden run of text whose line height equals a word mask's, so splitting changes no height. The words keep their place in the load sequence (stagger x 4 after it starts) or start at once if the fonts were later. Below 360 px the two hero pills use 20 px side padding (24 px elsewhere): at 320 the web font made them 0.4 px too wide for one row, so they wrapped as the font arrived and the hero grew 8 px.

### Motion layer additions

- `src/components/transition/PageWipe.tsx` and `TransitionLink.tsx`, with `src/lib/page-wipe.ts`: the page-change wipe (below). Web Animations API with the motion tokens, so the layout still never loads GSAP.
- `motion.ts`: `motionScene.collection` (heading rise 110 percent, banner drift 48 px desktop and 24 px phones), `motionLimits.wipeFailsafeMs` (1500), and `secondsFromMs()` for computed millisecond limits in GSAP code.
- `tokens.css`: `--z-wipe` (800), `--color-backdrop` (filter sheet), `--color-tile-all`.

### Scenes, by layer

| Where | Layer | How |
| --- | --- | --- |
| Collection heading reveals word by word on load | Structural | GSAP, slow token (600 ms) and 70 ms stagger (hero tokens stay on the home hero). The title is split into words only after `document.fonts.ready` (at most 600 ms), so no word box moves when the web font swaps in. |
| Collection banner image drifts against the scroll | Structural | ScrollTrigger scrub, 48 px desktop, 24 px phones (rule 8). Scroll-linked rather than a looping ambient drift, so it needs no pause control (WCAG 2.2.2). Never faded (likely LCP on phones). |
| Product grid, first view, phones (2 columns) | Structural | Left column from the left, right column from the right, 12 percent of the viewport width plus fade, slow token, 70 ms stagger, once per card (`ScrollTrigger.batch`, `once: true`). The page clips `overflow-x`. |
| Product grid, first view, tablet and desktop (3 and 4 columns) | Structural | Rise 24 px plus fade, same stagger, once per card. |
| Product grid after a filter or sort change | Feedback | No side slide again. Cards in view fade up 12 px in 320 ms (base token); the stagger is the 60 ms token capped so the last card is fully shown by 600 ms (rule 2). Removed cards unmount at once; cards out of view are simply shown. The grid keeps its previous height for 320 ms, inside the 500 ms input window. |
| Filter sheet slides up, backdrop fades | Feedback | CSS transform and opacity, base token, ease-out. |
| Filter options and chips press | Feedback | Scale 0.96 on press, fast token. |
| Page change: sand panel wipes across | Structural | 450 ms in total: covers from the left in 225 ms, the navigation runs, uncovers to the right in 225 ms once the pathname has changed; ease-in-out. 1.5 s failsafe; never takes pointer events. The new page's heading reveal plays as it uncovers. |

### What changed from the plan, and why

- **Fonts are `display: swap` again** (owner's decision): see "Fonts and layout shift" above. To keep phones at exactly 0, the collection heading splits into words only after the fonts are ready, and the breadcrumb's first crumb has a fixed minimum width.
- **The wipe is 225 ms cover plus 225 ms reveal, with the navigation in between**, so on a slow network the panel can stay up longer than 450 ms while the next page loads, up to the 1.5 s failsafe.
- **Back and forward do not wipe.** They navigate normally (and restore scroll); only link clicks wipe. Under reduced motion there is no wipe at all.
- **After a filter change, cards fade up instead of sliding** (the Phase 2 brief), so the side-in plays once per card per visit only.
- **The banner image drift is scroll-linked**, not a looping ambient drift, so it needs no pause button.
- **Reduced motion** shows the grid, the heading and the banner at once, with no wipe; the filter sheet appears without sliding.
- **Filtered or sorted URLs on load** (`?colour=`, `size`, `price`, `sort`): the static HTML holds the default view, so the head script (`src/lib/no-flash.ts`) sets `data-view-pending` on `<html>` before first paint and the collection browser (toolbar, count, chips, grid) is hidden with `visibility` (its space kept). The browser removes the attribute in the same layout effect that applies the URL state; failsafe: the head script removes it after 600 ms (`motionLimits.maxHiddenMs`) whatever happens. Hydration often comes later than 600 ms (1 to 3 s on Slow 4G), so the switch itself must not shift: the cards are still held by their reveal pre-hide until the script runs, and the Filter button's count is a corner badge (like the bag count) so it never widens the button and wraps the sort. Limit: under reduced motion the cards are not pre-hidden, so if the script arrives after 600 ms a sorted URL shows the default order first and then reorders (measured 0.054 at 390).

## Built in Phase 3 (product page)

No GSAP on product pages: CSS transitions and keyframes, a few passive listeners, one IntersectionObserver (fit scale). Script values in `motionScene.product` (zoom 2x, lightbox 2x, "Added" hold 1600 ms).

### Scenes, by layer

| Where | Layer | How |
| --- | --- | --- |
| Load: gallery slides in 48 px; title, price and material rise 24 px with the 70 ms stagger | Structural | CSS keyframes, slow token, ease-out, `backwards` fill, only under `html.js` and no reduced-motion preference. The gallery image is never faded (LCP). Price fully shown by 740 ms, visible from the first frames (rule 2). |
| Colour change: images crossfade | Feedback | Every colour is a layer in each frame; the gallery's `data-colour` picks the visible one; opacity, base token (320 ms). |
| Gallery swipe and dots; thumbnail rail's active frame slides | Feedback | Native scroll-snap; dots follow the scroll (rAF); the rail frame moves with transform, base token. |
| Cursor zoom (pointer devices) | Feedback | 2x scale plus a translate that keeps the point under the cursor in place; fast-token transition on enter and leave. |
| Lightbox fades in; image pans | Feedback | Opacity, base token; drag sets a transform directly (no transition), clamped to the image edges. |
| Size picked: pops 0.96 to 1; fit hint fades in | Feedback | CSS keyframes, fast token (pop) and base token (hint). |
| "Select a size": ring around the picker fades in and out twice | Feedback | Opacity only, slow token x 2, ease-in-out; no shaking. |
| Add to bag: label morphs to a check and "Added" for 1.6 s; header badge bounces once | Feedback | Opacity and transform, base token. The header returns into view on add. |
| Fit scale marker slides into place once on screen | Feedback | Transform and opacity, slow token, once. |
| Sticky buy bar slides up below 1024 px | Feedback | Transform, base token, ease-out; visibility after the slide on hide. |
| Size guide drawer slides in (right from 768 px, bottom sheet on phones); backdrop fades | Feedback | Transform and opacity, base token, as the filter sheet. |
| Accordion panels open and close | Feedback | **The one exception to rule 3**: the panel's grid row animates from 0fr to 1fr (a height change), base token, ease-out. Allowed because it is only ever started by the visitor pressing a heading (never on load or scroll), so it is not counted as layout shift, and a height animation is the only way the content below can follow smoothly. The chevron turns with transform. Reduced motion: no animation. |

### Reduced motion and no JavaScript

- Reduced motion: nothing slides or rises on load, no crossfade, no zoom transition, no pop, no highlight ring, no morph transition, no badge bounce, the bar and drawer appear without sliding, accordions open at once. Zoom and the lightbox still work.
- No JavaScript: everything is in place (load motion runs only under `html.js`), every accordion panel is open, the first colour's images show, and the buying controls are hidden (`data-js-only`).

### What changed from the plan, and why

- **Add to bag has no flying image and no drawer yet**: Phase 4 adds fly-to-cart and the cart drawer, as planned in the phase prompt (done, see "Built in Phase 4").
- **The lightbox opens on click and Enter too**, not only on tap, so keyboard and desktop users reach the full-screen view.
- **The sticky bar watches scroll per frame**, not with an IntersectionObserver, because a fast jump past the button never changes its intersection.


## Built in Phase 4 (cart and checkout)

No GSAP: CSS transitions and keyframes, and the Web Animations API for the flight. Script values in `motionScene.cart` (landing share, curve control point, samples, fade, 96 px fallback, 6 stagger steps).

### Scenes, by layer

| Where | Layer | How |
| --- | --- | --- |
| Add to bag: label morphs to a check (Phase 3), the current gallery image flies to the bag button along a gentle curve, the badge bounces when it lands, the drawer opens | Feedback | `src/components/cart/fly-to-cart.ts`. The pair is in the bag before anything moves. A clone (`data-cart-flight`) is animated with transform and opacity only: a quadratic curve sampled into 13 keyframes, slow token (600 ms) with the ease-out curve over the whole flight, shrinking to half the bag button's width and fading to 0.35 over the last 30 percent. The header is held in view for the flight and the landing point is the bag button's resting position, so the clone lands where the header ends up while it slides back (the header is fixed: no layout change). The sticky bar's add starts from the pressed button (96 px square) when the gallery is off screen. No measurable bag button: no flight, the badge bounces, the drawer opens. |
| Cart drawer: backdrop fades, panel slides in from the right | Feedback | CSS, base token, ease-out (transform and opacity), as the size guide drawer. Up to 420 px wide (`--cart-drawer-width`), full width below that. |
| Drawer lines stagger in | Feedback | CSS keyframes each time the drawer opens: 24 px from the right plus fade, slow token, 70 ms stagger after a 180 ms lead, capped at 6 steps. |
| Free-shipping bar fills | Feedback | `scaleX` transition, slow token, ease-out; fills from empty when the drawer opens or `/cart` loads, and follows every quantity change. |
| Stepper press | Feedback | Scale 0.92, fast token. |
| Checkout step change | Feedback | The new step slides 24 px and fades in (from the right going on, from the left going back), base token, ease-out; focus moves to its heading. |
| Checkout progress bar | Feedback | `scaleX` transition, slow token, ease-out, one third per step; fills from empty on load. |
| Phone order summary opens | Feedback | Opacity, base token; the chevron turns (transform). |
| Confirmation check | Feedback | The ring scales 0.6 to 1 and fades in (slow token); the tick then draws itself (`stroke-dashoffset`, slow token, after the base token). |

### Reduced motion and no JavaScript

- Reduced motion: no flight (the badge count updates), the drawer fades in and out (150 ms reduced token) without sliding, no line stagger, the shipping and progress bars jump, steps change without a slide, the confirmation check is drawn from the start.
- No JavaScript: the bag button is a link to `/cart`; the drawer is never shown (`data-js-only`). `/cart`, `/checkout` and the confirmation show their heading and a calm message that the bag needs JavaScript (the bag and the details live in browser storage).

### What changed from the plan, and why

- **The confirmation tick uses `stroke-dashoffset`**, the second named exception to rule 3. The Phase 4 brief asks for an SVG stroke draw; it is paint-only (no layout), runs once on a 64 px icon, and the ring around it uses transform and opacity.
- **The badge bounces when the flight lands**, not on the add itself, so the three beats read in order: fly, bounce, drawer.
- **Reduced motion keeps a 150 ms fade on the drawer**, as the brief allows ("fade at most"); nothing else in the cart moves.

## Built in Phase 5 (reviews)

No GSAP: CSS keyframes keyed on a play state, one Web Animations call per list change, and one rAF count-up. Script values from `motion.ts` (`ms`, `px`, `easing`, `bezierEase`). Code: `src/components/reviews/review-motion.ts` and `observePlayOnce` in `src/lib/reveal.ts`, which sets `data-play` to `pending`, then `run` the first time the element is on screen, or `done` at once under reduced motion. The state is set by script only, so without JavaScript nothing is hidden. A scene settled to `done` before it entered never plays.

### Scenes, by layer

| Where | Layer | How |
| --- | --- | --- |
| Average counts up from 0.0 when the summary enters | Structural | rAF over the slow token with the ease-out curve, writing the same text node; one decimal and tabular figures, so the width never changes. Cosmetic: the final number is in the HTML, and screen readers read the fixed sentence "Rated 4.1 out of 5 from 10 sample reviews". |
| Distribution bars grow | Structural | `scaleX` from 0 to the share (the bar's resting transform), slow token, ease-out, 70 ms stagger, once. |
| Fit meter marker slides to its place | Structural | From the left end, transform and opacity, slow token, after the five bars (stagger x 5), once. |
| First page of review cards rises | Structural | 24 px plus fade, slow token, 70 ms stagger by index, once. Any sort, filter or "Show more" before or after settles it (`done`), so cards never replay it. |
| Sort or filter change | Feedback | The whole list (or the empty state) fades in with a 6 px rise (`--motion-distance-lift`), base token, ease-out. No per-card choreography. The list is swapped at once, at the press or key, so any height change happens inside the input window. |
| "Show more" | Feedback | The new cards fade in (opacity, base token); focus moves to the first new card. |
| Star rating input | Feedback | Hover or focus fills the stars up to that one: the full star fades in and scales 0.7 to 1, fast token. |
| Distribution bars, chips, Helpful, buttons pressed | Feedback | Scale 0.96 to 0.98, fast token. |
| "Write a sample review" opens and closes | Feedback | The accordion pattern from Phase 3: the panel's grid row 0fr to 1fr, base token, the chevron turns (the named height exception, user-started only). |
| Confirmation after submit | Feedback | Fades in with an 8 px rise, base token. |

No looping motion in the reviews.

### Reduced motion and no JavaScript

- Reduced motion: every play state is `done` at once, so the bars, marker, cards and number are in place; no count-up, no list fades, no star pop, no press scale, the form opens at once, the confirmation appears without moving.
- No JavaScript: the summary, the label and the first five reviews (default order) are in the HTML and fully visible; sort, filters, "Show more", "Helpful" votes and the form are hidden (`data-js-only`).

### What changed from the plan, and why

- **The review form opens in place (accordion), not in a modal.** Simpler: it reuses the product page accordion, needs no focus trap, and the new review appears right below it.
- **Card rise uses CSS keyframes keyed on `data-play`, not `data-reveal`.** One observer for the list instead of one per card, and the reveal can be settled when the visitor changes the list, so cards never replay it.


## Built in Phase 6a (content pages)

About, size guide, shipping and returns, contact, FAQ, care, privacy, terms and the branded 404. No GSAP: CSS keyframes, the IntersectionObserver reveal (`src/lib/reveal.ts`) and two light scroll scenes (`src/lib/scroll-scene.ts`: one passive listener each, work batched in one rAF, only while the element is near the screen). Scene values in `motionScene.content` (heading rise 110 percent, image drift 40 px desktop and 24 px phones, timeline draw line at 60 percent of the viewport, result scale 0.96, 404 tip 16 degrees, stagger cap 6).

### Scenes, by layer

| Where | Layer | How |
| --- | --- | --- |
| Page headings (every content page) reveal word by word on load | Structural | `WordReveal`: split into word masks only after `document.fonts.ready` (at most 600 ms), as the collection header. Until then the unsplit text is held invisible by a CSS animation of the slow token (600 ms = `maxHiddenMs`, `forwards`); if that hold has already ended when the split comes (slow network), the words appear in place without moving, so nothing hides twice. Words rise 110 percent of their height plus fade, slow token, 70 ms stagger. |
| Intro lede rises after the words | Structural | CSS keyframes, 24 px, slow token, delay stagger x 3, `backwards`. |
| About: the timeline line draws as you scroll | Structural | `useScrollDraw`: `--draw` (0 to 1) as the point 60 percent down the viewport passes through the steps; the fill is `scaleY(var(--draw))` from the top. It only ever grows, so it is drawn once. |
| About: each making step rises once | Structural | `data-reveal` (24 px plus fade, slow token) as each step enters. |
| About: material cards and collection tiles stagger in | Structural | `RevealScope group`: the cards reveal together with the 70 ms stagger when the row enters. |
| About: image drift (three images) | Structural | `ParallaxImage`: the image moves 0 to 40 px (desktop) or 0 to 24 px (phones, rule 8) against the scroll inside a frame that clips it; the drift box is 40 px taller than the frame, so no edge shows. Never faded (the intro image is in the first screen). Scroll-linked, so no pause control is needed. |
| Size guide: measure steps rise once | Structural | `data-reveal` inside `RevealScope`. |
| Size guide: calculator result | Feedback | Each new result fades in and scales 0.96 to 1, base token, ease-out (keyed per result). The result box keeps its height (room for the longest message at 320 px), so a result moves nothing below it. Unit pills and the button press to 0.96, fast token. |
| Care: tips rise once | Structural | `data-reveal` inside `RevealScope`. |
| FAQ: questions rise once on load | Structural | CSS keyframes, 24 px, slow token, stagger capped at 6 steps. |
| FAQ: answers open and close | Feedback | The Phase 3 accordion (grid row 0fr to 1fr, base token; the named height exception, visitor-started only); the chevron turns. |
| Contact: confirmation | Feedback | Fades in with a 6 px rise, base token; focus moves to its heading. |
| 404: the odd pair enters | Structural | One shoe slides in 48 px, the second drops 24 px and tips into its 16 degree rest, slow token, the second after stagger x 3. Once, on load. |

### Reduced motion and no JavaScript

- Reduced motion: no hold and no word rise, no lede rise, no reveals (every `data-reveal` is shown at once), the timeline line is drawn in full, no image drift, no FAQ rise, the calculator result and the contact confirmation appear without moving, the 404 drawing is simply there, accordions open at once.
- No JavaScript: `html.js` is never added, so no CSS hides anything; reveal states are set by script only; the line is drawn in full; every FAQ answer is open; the calculator and the contact form are hidden (`data-js-only`; the size chart gives the same answer, and the contact page says why).

### What changed from the plan, and why

- **Content already on screen at hydration does not reveal** (`settleInView` in `src/lib/reveal.ts`). The server HTML paints it before the script runs; hiding it at hydration to fade it back would flash. Only content entering later reveals; the heading and lede animate with CSS from the first paint instead.
- **The About intro is top-aligned beside its image on desktop.** Centred, the text block moved as the web font changed its height (layout shift 0.00395 at 1440 under Slow 4G).
- **No CSS `position: sticky` image beside the timeline**: it would read as pinning, which reduced motion forbids and the brief keeps for the one materials scene.

## Built in Phase 6b (signature scenes)

GSAP only for the materials story (home page, which already loads it). Search and favourites use CSS transitions and keyframes. Scene values in `motionScene.story` (image drift 40 px desktop, 24 px phones); the pin query is `motionMedia.storyPinned`.

### The pinned materials story: rules and fallbacks

- **The only pinned section on the site** (brief). Home page, after New arrivals and before the promises (the brief's order).
- **How it pins without layout shift.** The section reserves its scroll length in CSS from the first paint: `--story-pin-length` (250svh, with a 250vh fallback), about 1.5 screens of pinned scrolling plus the stage itself. The stage inside is `position: sticky` for that length, `100svh` tall. ScrollTrigger (`start: top top`, `end: bottom bottom`) maps the scroll through that length to the slide. GSAP's own pin spacer is not used: it is added by script after the first paint and would push the page down (layout shift).
- **Pinned only when all hold:** JavaScript ran (`html.js-scene`, rule 11), no reduced-motion preference, viewport taller than 600 px (`motionLimits.pinMinViewportHeightPx`), and the setup did not throw. CSS and `gsap.matchMedia` use the same query, so the layout and the script always agree. Otherwise the three panels are a plain stacked list, nothing moves and nothing is hidden. If the setup throws, the section gets `data-story="static"` (stacked). If the motion script never starts, `html.js-scene` is removed 4 s after window `load`, which also stacks it (and the script then stays stacked). The 4 s no-flash failsafe (`html.js`) no longer touches the story: before Phase 7b step 7 it stacked the story mid-load on slow networks, a full-viewport shift.
- **Motion (transform only).** The track slides sideways one panel per step; each step uses the ease-in-out token, so every panel comes to rest before the next one moves. The progress line fills with `scaleX`; the three ticks mark the panels reached (a colour switch, not animated). Each image drifts sideways inside its square frame against the slide, at most 40 px on desktop and 24 px on phones (rule 8); the drift box is wider than the frame by the drift on both sides, so no edge shows. Panels are full width; the stage clips them (`overflow: clip`, so focus can never scroll it sideways).
- **Native scrolling only.** No snapping, no scroll hijack, no smooth-scroll library.
- **Mobile address bar.** Heights use `svh`, `ScrollTrigger.config({ ignoreMobileResize: true })`, and the trigger uses `invalidateOnRefresh`, so a refresh or resize rebuilds positions and panel widths.
- **Keyboard and screen readers.** The DOM order is the reading order: heading, then panel 01, 02, 03, each with a label, heading, text, link and image. All text is always in the DOM. Tab into a panel's link scrolls the page (instantly) to where that panel rests.
- **No pause control needed.** The slide and the image drift both follow the visitor's own scrolling; nothing in the story moves or advances by itself (checked in Phase 7b step 5, when the shared pause was removed).
- **Cleanup.** On unmount (route change) the trigger is killed, inline transforms are cleared and the panels' state attributes removed; `gsap.matchMedia` reverts the scene when the query stops matching (resize under 601 px, reduced motion turned on).

### Scenes, by layer

| Where | Layer | How |
| --- | --- | --- |
| Materials story: panels slide sideways, progress line fills, ticks mark the panel | Signature | ScrollTrigger over the CSS-reserved length, quick setters, ease-in-out per step. |
| Materials story: image drift | Signature | Part of the same scene, capped at 24 px on phones. |
| Search overlay opens: fade, panel slides 24 px down into place | Feedback | CSS, base token, ease-out. Closed: transparent and `visibility: hidden` after the fade. |
| Search results enter | Feedback | 6 px rise plus fade, base token, 60 ms stagger; the delay stops growing after the sixth result. Replays for each new query (the list is keyed by it). |
| Search match | Feedback | Matched text is underlined in the accent and set in the medium weight (no animation). |
| Favourite heart pressed | Feedback | The heart pops (scale 0.8, 1.15, 1) and its fill fades and grows in, fast token. Started by script on a press only (`data-pop`), never when a stored favourite appears after hydration. |
| Favourite removed on /favourites | Feedback | The card fades and scales to 0.96, base token, then leaves; focus moves to the next saved heart or the heading. |

### Reduced motion and no JavaScript

- Reduced motion: the story is stacked and still; the search overlay fades (150 ms reduced token) without sliding, with no result stagger; no heart pop; a removed favourite leaves at once.
- No JavaScript: the story is stacked with all text visible; the header's search icon is a link to `/search`, whose GET form and server-rendered results work without script; `/favourites` says it needs JavaScript (favourites live in the browser).

### What changed from the plan, and why

- **The pin uses CSS `position: sticky`, driven by ScrollTrigger, not ScrollTrigger's `pin`.** The prompt asks for a reserved pin spacer and layout shift 0: a CSS-reserved height and a sticky stage give exactly that from the first paint, and avoid re-parenting the section into a script-made spacer.
- **Pin length is 2.5 small viewport heights in total** (section height), so about 1.5 screens of scrolling move the three panels.
- **Square image frames** for all three panels: a 4:5 portrait file loses about 10 percent at top and bottom, the 3:2 landscape sole file about 17 percent at each side; `object-fit: cover`, centred. Keep each subject in the middle of the frame (docs/image-recon.md).
