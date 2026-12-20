# Halden design system

From `docs/halden-brief.md`. The system is quiet and tonal, so the shoes and the motion carry the page. Everything is a token: no hard-coded colours or sizes in components. Tokens live in `src/styles/tokens.css`; see them rendered at `/dev/tokens` (development only).

## Colour

### Palette (raw, only inside tokens.css)

| Token | Hex | Use |
| --- | --- | --- |
| Oatmeal `--palette-oatmeal` | #F4EFE7 | Page background |
| Sand `--palette-sand` | #E6DCCB | Cards, Court tile |
| Stone `--palette-stone` | #CDC3B2 | Loafer tile, lines, borders |
| Cork `--palette-cork` | #B89D7D | Cork tile |
| Cognac `--palette-cognac` | #9E5A2B | The only accent: buttons, icons, large text |
| Espresso `--palette-espresso` | #2A201A | Text, dark sections |
| Umber `--palette-umber` | #6A5D52 | Secondary text |

### Semantic tokens (what components use)

| Token | Value | Use |
| --- | --- | --- |
| `--color-page` | oatmeal | Page background |
| `--color-surface` | sand | Cards, one step darker than the page |
| `--color-surface-raised` | oatmeal | Drawers and popovers sitting above a surface |
| `--color-border` | stone | Lines, borders |
| `--color-text` | espresso | Text |
| `--color-text-muted` | umber | Secondary text |
| `--color-accent` | cognac | The only accent |
| `--color-accent-contrast` | oatmeal | Text and icons on the accent |
| `--color-tile-court` / `-loafer` / `-cork` | sand / stone-warm (#ccb29c, Phase 7a: matches the loafer photo edge) / cork | Collection tile tints |
| `--color-dark-bg` / `--color-dark-text` | espresso / oatmeal | Dark sections |
| `--color-hero-from` / `--color-hero-to` | sand / oatmeal | Tonal gradient (160 deg) of the home hero panel (removed in Phase 7b step 4, back in step 5) and the /dev/fonts sample surface |
| `--color-glass` / `--color-glass-edge`, `--blur-glass` | translucent oatmeal, 14 px | Frosted glass chips |
| `--color-shoe-shadow` | translucent espresso | Soft shadow under the hero shoe |
| `--color-dark-text-muted` | stone (9.1:1 on espresso) | Secondary text on dark sections (footer) |
| `--color-swatch-<product>-<colour>` (18) | median suede colour of each side photo (`npm run sample:swatches`) | Colour dots on product cards and product pages; umber hairline ring (5.6:1), so pale dots never rely on their own contrast |
| `--color-swatch-stone` / `-sand` / `-espresso` | median of their products | Colour filter dots |
| `--color-input-border` | umber (5.6 on oatmeal) | Checkout field and option borders (Phase 4) |
| `--color-error` | cognac (4.6 on oatmeal) | Checkout error text and borders, on the page colour only (Phase 4) |
| `--color-focus-ring` | espresso | Focus outline on light surfaces |
| `--color-focus-ring-on-dark` | oatmeal | Focus outline inside `[data-surface="dark"]` |

### Contrast (checked by `npm run check:tokens`, rules in `src/lib/contrast.ts`)

| Pair | Ratio | Allowed for |
| --- | --- | --- |
| Espresso on oatmeal | 13.9 | Everything |
| Umber on oatmeal | 5.6 | Text, including small |
| Umber on sand | 4.7 | Text, including small |
| Cognac on oatmeal | 4.6 | Text, including small |
| Cognac on sand | 3.9 | Large text, icons and button fills only, never small body text |

Light theme only: no dark mode and no toggle.

## Type

- One family, Plus Jakarta Sans, for display and body (Phase 7b, option B of the second round at `/dev/fonts`, chosen by the owner in December 2026). `--font-heading` and `--font-body` both point at it (`--font-sans`); weight and tracking do the work a second family used to do.
- Large headings (28 px and up: hero, section titles, collection and product page names, the marquee): weight 500, `--letter-spacing-heading` -0.03em, `--line-height-tight` 1.04, sentence case.
- Headings below 28 px, product names on cards, small labels, nav links and buttons: weight 600 (`--font-weight-semibold`), normal tracking (labels keep `--letter-spacing-label`).
- Body: weight 400. Prices: weight 600 with tabular figures. Prices and sizes use tabular figures (`font-variant-numeric: tabular-nums`).
- Wordmark font (Phase 7b step 6, the owner's pick from the "Wordmark candidates" on `/dev/fonts`): Cormorant Garamond 500, `--font-wordmark` (`--font-serif` from `src/styles/fonts.ts`), `--font-weight-wordmark` 500. Used for the wordmark only, always in capitals: the hero HALDEN, the header and phone-menu logo, the footer HALDEN. Nothing else uses it.
- Header and phone-menu logo: the link text stays "Halden" (its accessible name); CSS sets it in capitals (`text-transform`), `--font-size-logo` 28.8 px (24 px x `--logo-cap-match` 1.2, so its 18 px cap height matches the earlier Plus Jakarta Sans 600 logo at 24 px; caps measured 0.750 and 0.625 em, Phase 7b step 7), `--letter-spacing-logo` 0.1em, the footer wordmark's style at header size.
- Footer HALDEN: `--letter-spacing-wordmark` 0.02em. 4.092 em wide (measured), so `--font-size-wordmark` makes it exactly the width of the footer's content column (the footer is an inline-size container; at most `--container-width` less the gutters): it never runs past the column at any width. Line height 1, cut at the bottom by the footer.
- Hero wordmark (Phase 7b step 4; Cormorant since step 6): giant HALDEN in solid espresso (`--color-text`), tracking `--letter-spacing-hero-wordmark` -0.02em, decorative and aria-hidden. `--font-size-hero-wordmark` makes it 92% of the hero panel's content width at every viewport width (`100cqi` of the panel, an inline-size container): HALDEN is 3.852 em wide (3.972 at 0 tracking, measured in Chrome with one span per letter), so the size is a pure CSS function of the width (no script, no layout shift). Box from the measured metrics (ascent 0.924, descent 0.287): cap height `--hero-wordmark-cap` 0.625, line height `--hero-wordmark-line` 0.72, the clip line `--hero-wordmark-below` 0.042 em under the baseline. The shoe covers the lower 40% of the cap height, measured from the baseline.
- Self-hosted through `next/font`: Plus Jakarta Sans as one variable file (weights 400 to 600 used) and Cormorant Garamond as one file (500), both preloaded (latin only), so two families and four weights, as the brief allows. `display: swap` with preloading and next/font's size-matched fallback (Phase 2, owner's decision): the web font always shows, even on a slow first visit. Cost: a layout shift under 0.001 on desktop as the nav and headings take the web font; 0 on phones. The fonts are chosen in one place, `src/styles/fonts.ts`; `/dev/fonts` keeps them beside experiments (Bodoni Moda, Jost, and the other wordmark candidates: Instrument Serif, Marcellus, Italiana, Tenor Sans) that never load on the site.
- Scale: `--font-size-xs` 12 to `--font-size-4xl` 56, plus fluid `--font-size-display`, `--font-size-hero` (hero headline, two set lines sized to the copy block: at most 40 px on phones, 56 on tablets, 64 on desktop), `--font-size-hero-wordmark` (hero HALDEN) and `--font-size-wordmark` (footer HALDEN). Line heights: tight 1.04, snug 1.2, body 1.55.

## Shape and surface

- Big rounded panels for collection tiles and the footer: `--radius-28` (`--radius-panel`). The home hero panel (back in Phase 7b step 5 after step 4 removed it): inset `--hero-inset` 8 px, `--radius-28` on phones, `--radius-hero` 36 from 768, overflow clipped; the header sits over its top. `--radius-hero` also rounds the /dev/fonts samples.
- Product cards: `--radius-20` (`--radius-card`). Buttons and chips: `--radius-pill`.
- Cards are one step darker than the page (`--color-surface` on `--color-page`), with a soft shadow only on hover (`--shadow-hover`).
- Spacing on a 4 px scale (`--space-1` = 4 px up to `--space-32` = 128 px), generous vertical rhythm, content width 1280 px (`--container-width`).
- Tap targets at least 44 px (`--tap-target-min`). Z-index only from the `--z-*` scale.

## Components (built from Phase 1 on)

Built in Phase 1: `PillLink` (solid and outline), header and phone menu, hero with glass chips, collection tiles, `ProductCard`, footer. Layout tokens added: `--header-height` 64 px, `--hero-peek` 8svh (100vh fallback `--hero-peek-fallback`), `--hero-inset`, `--hero-safe-bottom` 80 px, `--hero-shoe-angle`, `--border-hairline`. Text on the stone and cork tiles is espresso only (umber fails there).


Built in Phase 2: collection header banner (rounded panel in the collection tint, breadcrumb, heading, description, count, decorative image; text on the tint is espresso only), the collection toolbar (count, sort select, filter groups as pill toggles with `aria-pressed`, colour swatches with names, EU size buttons, price bands), removable filter chips with "Clear all", the phone filter sheet (bottom sheet, `--color-backdrop`, "Show N shoes" solid pill and "Clear all" outline pill), the empty state on a sand panel, and the page-change wipe panel (sand). Cards narrower than 220 px (two columns on a phone) move the tag to the bottom of the image and step the name down a size.

Built in Phase 3 (product page, `src/components/product-page/`): breadcrumb with a collection pill, the product name in the heading font, gallery (4:5 frames on `--color-surface`, dot indicators below 1024 px, a 64 px thumbnail rail from 1024 px), colour swatches as named pills with a dot, size pills (selected: espresso fill; sold out: dashed border, struck-through number, umber text), the fit scale (cognac marker on a stone line), the cognac "Add to bag" pill (full width; compact in the sticky bar), the sticky buy bar (oatmeal, hairline top border, `--buy-bar-height` 72 px plus the safe-area inset), the size guide drawer (oatmeal panel, right drawer from 768 px, bottom sheet on phones), the lightbox (oatmeal, sand stage) and hairline accordions.

Built in Phase 4 (`src/components/cart/`, `src/components/checkout/`): the cart drawer (oatmeal panel up to `--cart-drawer-width` 420 px, hairline rules, full width on small phones), bag lines (4:5 thumbnail with a 12 px radius, name in the heading font, colour and size in umber, a hairline pill stepper with 44 px buttons, line price and an underlined Remove; sold-out lines say so in umber), the free-shipping bar (cognac fill on a stone track, 4 px), the `/cart` page (lines left, a sand summary card right from 1024 px), the order totals block, the checkout (step indicator with numbered circles and an espresso progress bar; fields with umber borders, 48 px tall, 12 px radius; errors in cognac with an outlined error summary; shipping options as bordered rows with radios; the concept notes beside a cognac rule; a collapsible sand summary on phones, sticky from 1024 px; the solid espresso "Continue" and "Place concept order" buttons) and the confirmation (cognac ring and tick, "Thank you" at 56 px, the sample order number on sand). Z-index: `--z-flight` (350) for the fly-to-cart image.

- Buttons: solid espresso pill (main action), outline pill (secondary), cognac pill (add to bag only).
- Product card: studio shot on a tinted tile, small pill tag (New, Back in stock), name, one-line material, price, colour dots, a small star rating with the sample review count ("4.1 (10)", Phase 5, owner's request), price, colour dots, size range.
- Concept notice: "Concept store by Ecom Elevate. No real orders." in small text in the footer, the phone menu and on the last checkout step (`CONCEPT_NOTICE` in `src/data/store.ts`). Exact wording, nowhere shortened.
- Glass chips: small frosted info chips (free returns, size guide, fit notes) used on the hero.
- Reviews: rating summary, star breakdown, list, sort, fit feedback, a working review form, all labelled as sample content.

Built in Phase 5 (`src/components/reviews/`): stars as SVG with a partial fill (cognac on stone, 16 px on cards, 20 px under the product title, 24 px in the summary); the sample label as an outlined pill under the "Reviews" heading; the large average in the heading font at 56 px; five distribution bars (cognac on a sand track, 8 px, each a 44 px toggle row, espresso outline when pressed); the fit meter (cognac marker on an umber line, shares beneath); review cards between hairline rules, with a 40 px illustrated initials disc (sand, stone or cork tint), name, colour and size in umber, the date, stars, the title in the heading font, the body, an outlined fit tag and an outlined "Helpful (n)" pill (espresso fill once pressed); filters as four labelled selects, chips as espresso pills; the form fields as in the checkout, a 48 px star input, fit pills, a sand note card and a confirmation beside a cognac rule; the "Your sample review" tag as a small espresso pill.
- Accessibility: keyboard and screen-reader support for the drawer, gallery, size picker and filters; visible focus; 44 px tap targets; a skip link in the layout.

## Images

Every shot follows one recipe: same light, same background, same crop. 4:5 portrait, at least 1600 px on the long side, background #F4EFE7 for cards; the hero shoe and anything that parallaxes is a clean cut-out with a transparent background. File names: `product-colour-view` (for example `ashby-stone-side.png`) in `public/products/`. Full prompt template and shot lists: the brief's "Image brief". Until real images exist, SVG placeholders are used (see PLACEHOLDERS.md).

## Voice

Calm and exact. Short sentences, material and fit facts instead of hype. No superlatives and no urgency tricks. No invented customer claims. Example tagline: "Suede upper on a gum rubber cupsole."
