# Halden motion spec

From `docs/halden-brief.md`. Motion is obvious on every page and always has a reason.

## Layers

Every animation belongs to exactly one layer.

1. **Signature**: a few big, memorable moments per page (hero, materials story).
2. **Structural**: shows how the page is built (sections and grids entering, headings revealing).
3. **Feedback**: answers what the visitor just did (hover, tap, add to bag).
4. **Ambient**: keeps the page quietly alive (marquee, soft shadow drift).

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
| `--motion-duration-ambient-drift` | 8000 ms | Hero shoe shadow drift |
| `--motion-ease-out` | cubic-bezier(0.22, 1, 0.36, 1) | Reveals, drawers |
| `--motion-ease-in-out` | cubic-bezier(0.65, 0, 0.35, 1) | Page wipes, pinned sections |
| `--motion-ease-linear` | linear | Reduced-motion fade, marquee |

In script, use `ms("--motion-duration-base")`, `easing("--motion-ease-out")` or `bezierPoints(...)` from `motion.ts`; limits (600 ms max hidden, 24 px phone parallax, 600 px pin height) are in `motionLimits`.

## Choreography by place

| Where | What moves | Layer |
| --- | --- | --- |
| Hero, load | Panel unmasks and scales 1.08 to 1; the shoe slides in and settles at its angle; "HALDEN" letters rise; headline reveals word by word; 3 glass chips float in one after another | Signature |
| Hero, scroll | Shoe drifts and tilts; the giant word moves slower (parallax); hero scales down slightly as it leaves; scroll cue bobs until first scroll | Signature |
| Header | Transparent over hero, solid after; hides on scroll down, returns on scroll up | Structural |
| Collections (3 tiles) | Tiles slide in from their own side (about 12 percent of screen width plus fade); image inside drifts 8 percent against the scroll | Structural |
| Product grid | Mobile 2 columns: left column from the left, right column from the right, 70 ms stagger; desktop: rise with stagger. Once per card | Structural |
| New arrivals row | Swipe row with scroll-snap; the centred card scales 0.92 to 1; thin progress bar fills | Structural |
| Materials story | One pinned section: suede, stitching and sole panels slide sideways as you scroll down; the only pinned section on the site | Signature |
| Marquee | Slow ticker of materials (Suede, Cork, Gum sole, Leather lining) | Ambient |
| Card hover or tap | Lift 6 px, image tilts toward the pointer (desktop only), colour dot swaps the image with a 320 ms crossfade | Feedback |
| Page change | Sand panel wipes across in 450 ms, new page reveals its first section | Structural |
| Product gallery | Swipe with snap; cursor-follow zoom on desktop, tap to zoom on phones; thumbnails slide the active frame | Feedback |
| Size picker | Selected size pops (scale 0.96 to 1, 180 ms); fit hint fades in beneath | Feedback |
| Sticky buy bar (mobile) | Slides up after the main button leaves the screen | Feedback |
| Add to bag | Button morphs to a check; the shoe image flies to the bag icon; the badge bounces; the cart drawer slides in from the right | Feedback |
| Cart drawer | Backdrop fades; items stagger in; free-shipping bar fills with ease-out | Feedback |
| Reviews | Star bars fill and numbers count up on entry; review cards rise | Structural |
| Footer | Giant HALDEN wordmark reveals letter by letter | Signature |
| Hero shoe shadow | Slow 8 second drift | Ambient |

## Rules

1. Every reveal plays once, the first time the element enters the screen, never on every scroll.
2. Price, size picker and the buy button are never hidden for more than 600 ms by an animation.
3. Animate transform and opacity only. Nothing animates width, height, top or left.
4. The hero image (the largest paint on the page) is never faded in from zero opacity; it slides or scales only, so loading speed is not hurt.
5. Reserve space for everything that moves, so layout shift stays at 0.
6. Reduced motion: no parallax, no pinning, no flying image; reveals become a 150 ms fade.
7. No JavaScript: all content is visible; reveal classes are added by script.
8. Phones: no pointer tilt, parallax capped at 24 px, native scrolling (no smooth-scroll library), pinned section only on viewports taller than 600 px.
9. It must hold 60 fps on a mid-range Android phone. If a scene drops frames, it is simplified, not shipped.

These rules are indexed in comments at the top of `src/lib/motion.ts` and `src/lib/reveal.ts`.

## Tools

- **GSAP with ScrollTrigger** for scroll-linked scenes (hero, materials story, parallax). Licence terms to be confirmed before the first install (start of Phase 1). Not installed yet.
- **CSS transitions and IntersectionObserver** for simple reveals and feedback. Available now: `src/lib/reveal.ts` (`useReveal`, `observeReveals`, `useReducedMotion`) with the `[data-reveal]` states in `src/app/globals.css`. Stagger siblings with `--reveal-index` (delay = `--motion-stagger` x index).
- **A smooth-scroll library** on desktop only, and only if it passes the checks in the phase plan. Never on phones.
- All values come from `motion.ts` and the motion tokens; no magic numbers in components.
