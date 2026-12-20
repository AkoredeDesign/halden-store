Halden: design brief, motion spec and build plan
Dec 7, 2026 · @Waliyullahi Abolade
Direction at a glance
Halden is an invented men's footwear brand: mature casual suede shoes in warm neutrals, built as a custom Next.js store that proves both animation craft and real store design.
• Goal: impress clients and developers. Motion is obvious on every page, and every animation has a job.
• Platform: custom front end (Next.js, TypeScript, CSS Modules), not Shopify. The live link is public with no password: https://halden.ecomelevatehq.com, a subdomain of Ecom Elevate, with the free vercel.app address as the fallback. Product data is shaped like Shopify products and variants, so it could move onto a real store later.
• Catalogue: 3 collections, 8 products, 2 or 3 colours each (see Catalogue).
• Look: warm oatmeal and sand surfaces, espresso text, one cognac accent. Serif headings, clean sans for everything else.
• Mobile first: a full-screen hero on phones, cards that slide in from the sides as you scroll.
Concept-store rules (they protect the brand and Ecom Elevate):
1.  A small notice, "Concept store by Ecom Elevate. No real orders.", sits in the footer and on the last checkout step.
2.  The cart and checkout work, but no payment is taken.
3.  Reviews are fully built (summary, list, sorting, form) and labelled "Sample reviews, concept store". No real faces or names; avatars are illustrated initials.
4.  No review or rating structured data, and the whole site is set to noindex.
5.  No real brand names, logos or photos. "Halden" is used only as the brand wordmark, never as a model name.
Design system
The system is quiet and tonal, so the shoes and the motion carry the page. Everything is a token: no hard-coded colours or sizes in components.
Colour tokens
Token
Hex
Use
Oatmeal
#F4EFE7
Page background
Sand
#E6DCCB
Cards, Court tile
Stone
#CDC3B2
Loafer tile, lines, borders
Cork
#B89D7D
Cork tile
Cognac
#9E5A2B
The only accent: buttons, icons, large text
Espresso
#2A201A
Text, dark sections
Umber
#6A5D52
Secondary text
Contrast: espresso on oatmeal 13.9, umber on oatmeal 5.6, umber on sand 4.7, cognac on oatmeal 4.6. Cognac on sand is 3.9, so on cards it is used only for button fills, icons and large text, never small body text.
Type
• Headings: a refined serif (large, tight, sentence case), used for hero lines, collection names and product titles.
• Everything else: a clean sans (navigation, prices, labels, buttons, body). Prices and sizes use tabular figures.
• Self-hosted fonts via next/font, two families, no more than four weights in total.
• Wordmark (Phase 7b step 6): Cormorant Garamond 500, only for HALDEN: the giant hero wordmark, the header and phone-menu logo (capitals) and the footer wordmark. All other text is Plus Jakarta Sans (400 to 600), so the site uses two families and four weights.
Shape and surface
• Big rounded panels (28 to 36 px) for hero and collection tiles; 20 px for product cards; pill buttons and chips.
• Cards are one step darker than the page, with a soft shadow only on hover.
• Spacing on a 4 px scale, generous vertical rhythm, content width 1280 px.
Components
• Buttons: solid espresso pill (main action), outline pill (secondary), cognac pill (add to bag only).
• Product card: studio shot on a tinted tile, small pill tag (New, Back in stock), name, one-line material, price, colour dots, size range, and a small star rating with the sample review count (added in Phase 5 at the owner's request).
• Glass chips: small frosted info chips (free returns, size guide, fit notes) used on the hero.
• Reviews: rating summary, star breakdown, list, sort, fit feedback, a working review form, all labelled as sample content.
Voice: calm and exact. Short sentences, material and fit facts instead of hype. No superlatives and no urgency tricks.
Motion spec
Motion is obvious on every page and always has a reason. It comes in four layers, and every animation belongs to exactly one.
1.  Signature: a few big, memorable moments per page (hero, materials story).
2.  Structural: shows how the page is built (sections and grids entering, headings revealing).
3.  Feedback: answers what the visitor just did (hover, tap, add to bag).
4.  Ambient: small cues that run by themselves and end within 5 seconds (the hero scroll cue). Nothing loops.
Timing tokens (one shared file, motion.ts)
Token
Value
Use
fast
180 ms
Taps, hovers, size picks
base
320 ms
Swatch crossfade, chips, buttons
slow
600 ms
Card and section reveals
hero
900 to 1200 ms
Hero load sequence
stagger
60 to 80 ms
Between siblings
ease-out
cubic-bezier(0.22, 1, 0.36, 1)
Reveals, drawers
ease-in-out
cubic-bezier(0.65, 0, 0.35, 1)
Page wipes, pinned sections
Choreography by place
Where
What moves
Layer
Hero, load
Panel unmasks and scales 1.08 to 1; the shoe slides in and settles at its angle; "HALDEN" letters rise; headline reveals word by word; 3 glass chips float in one after another
Signature
Hero, scroll
Shoe drifts and tilts; the giant word moves slower (parallax); hero scales down slightly as it leaves; scroll cue bobs until first scroll
Signature
Header
Transparent over hero, solid after; hides on scroll down, returns on scroll up
Structural
Collections (3 tiles)
Tiles slide in from their own side (about 12 percent of screen width plus fade); image inside drifts 8 percent against the scroll
Structural
Product grid
Mobile 2 columns: left column from the left, right column from the right, 70 ms stagger; desktop: rise with stagger. Once per card
Structural
New arrivals row
Swipe row with scroll-snap; the centred card scales 0.92 to 1; thin progress bar fills
Structural
Materials story
One pinned section: suede, stitching and sole panels slide sideways as you scroll down; the only pinned section on the site
Signature
Marquee
Slow ticker of materials (Suede, Cork, Gum sole, Leather lining)
Ambient
Card hover or tap
Lift 6 px, image tilts toward the pointer (desktop only), colour dot swaps the image with a 320 ms crossfade
Feedback
Page change
Sand panel wipes across in 450 ms, new page reveals its first section
Structural
Product gallery
Swipe with snap; cursor-follow zoom on desktop, tap to zoom on phones; thumbnails slide the active frame
Feedback
Size picker
Selected size pops (scale 0.96 to 1, 180 ms); fit hint fades in beneath
Feedback
Sticky buy bar (mobile)
Slides up after the main button leaves the screen
Feedback
Add to bag
Button morphs to a check; the shoe image flies to the bag icon; the badge bounces; the cart drawer slides in from the right
Feedback
Cart drawer
Backdrop fades; items stagger in; free-shipping bar fills with ease-out
Feedback
Reviews
Star bars fill and numbers count up on entry; review cards rise
Structural
Footer
Giant HALDEN wordmark reveals letter by letter
Signature
Hero shoe shadow
Slow 8 second drift
Ambient
Rules that keep it reasonable
1.  Every reveal plays once, the first time the element enters the screen, never on every scroll.
2.  Price, size picker and the buy button are never hidden for more than 600 ms by an animation.
3.  Animate transform and opacity only. Nothing animates width, height, top or left.
4.  The hero image (the largest paint on the page) is never faded in from zero opacity; it slides or scales only, so loading speed is not hurt.
5.  Reserve space for everything that moves, so layout shift stays at 0.
6.  Reduced motion: no parallax, no pinning, no flying image; reveals become a 150 ms fade.
7.  No JavaScript: all content is visible; reveal classes are added by script.
8.  Phones: no pointer tilt, parallax capped at 24 px, native scrolling (no smooth-scroll library), pinned section only on viewports taller than 600 px.
9.  It must hold 60 fps on a mid-range Android phone. If a scene drops frames, it is simplified, not shipped.
Tools
• GSAP with ScrollTrigger for scroll-linked scenes (hero, materials story, parallax). Licence terms to be confirmed before the first install.
• CSS transitions and IntersectionObserver for simple reveals and feedback.
• A smooth-scroll library on desktop only, and only if it passes the checks in the phase plan.
• All values come from motion.ts; no magic numbers in components.
Pages and features
The site has 8 page types. All of them work on a phone first.
Page
Sections and features
Home
Full-screen hero with floating shoe and glass chips; collections bento (Court, Loafer, Cork); new arrivals swipe row; materials story (pinned); marquee; "why Halden" promises; journal teaser; newsletter; footer with giant wordmark
Collection
Header banner with the collection tint; filter and sort (colour, size, price); product grid with side-in cards; mobile filter sheet
Product
Gallery with zoom; colour dots; size picker with size guide; fit note and fit slider; materials and care; add to bag with fly-to-cart; sticky buy bar on mobile; reviews; "complete the look" row; recently viewed
Cart
Slide-in drawer plus a full cart page; quantity stepper; free-shipping bar (threshold $200); order summary
Checkout
3 steps (contact, delivery, review) with a clear concept-store notice; no payment taken; confirmation page with an animated check
About / Craft
The Halden story, materials, how the shoes are made (all invented, clearly a concept)
Size and fit guide
Size chart (EU 40 to 46 with UK and US), how to measure, fit notes per collection
Utility
Search overlay, favourites list, 404, shipping and returns, contact
Behaviour
• Cart, favourites and recently viewed are stored in the browser (localStorage), with safe fallbacks if storage is blocked.
• Products come from one typed data file shaped like Shopify products and variants (title, handle, variants, options, images, price, tags).
• Search is client-side over that data.
• Every page has real metadata, but the site sets noindex and carries no review or rating markup.
• Accessibility: keyboard and screen-reader support for the drawer, gallery, size picker and filters; visible focus; 44 px tap targets.
Reviews system (sample content, labelled)
• Summary with average, count and a 5 to 1 star breakdown.
• Sort by newest, highest, lowest and most helpful; filter by rating.
• Fit feedback per review (runs small, true to size, runs large) and an overall fit meter.
• Helpful votes and a working "write a review" form (stays in the browser, shows a confirmation).
• 6 to 10 sample reviews per product, varied in length and rating, with specific comments about fit, sole comfort and suede care.
Catalogue
Three collections, 8 products, priced from $109 to $215 in USD. Prices are estimates for a premium-accessible tier and can be changed freely. All names are invented. Sizes EU 40 to 46.
Collection
Tile tint
Products
Price range
Court
Sand
3
$119 to $139
Loafer
Stone
3
$185 to $215
Cork
Cork
2
$109 to $119
Product
Collection
Price (USD)
Colours
Build
Fit note
Ashby
Court
129
Stone, Sand, Espresso
Suede upper, gum rubber sole, cream leather heel tab
True to size
Calder
Court
119
Sand, Espresso
Suede upper, white rubber sole, tonal stitching
True to size
Merrow
Court
139
Stone, Sand
Suede with cream leather side panel, gum sole
Size up if between sizes
Ellis
Loafer
215
Sand, Espresso
Suede penny loafer, leather lining, moderately thick sole
True to size
Soren
Loafer
185
Sand, Stone, Espresso
Unlined suede moc loafer, soft leather footbed, flexible sole
Runs slightly large. Size down if between sizes.
Quay
Loafer
199
Stone, Espresso
Suede loafer on a thick white platform sole
True to size
Marlo
Cork
109
Sand, Espresso
Two-strap suede sandal, brass buckles, moulded cork footbed with a suede-covered top
Runs narrow. Size up for wide feet.
Tobin
Cork
119
Sand, Stone
Suede buckle clog, cork footbed with a suede-covered top, dark rubber outsole
True to size
Store rules in the data
• Free shipping over $200; 30-day returns; free size exchange.
• Each product has 2 to 3 colours, 7 sizes, about 3 images per colour (side, pair, detail; see Image brief), and a materials and care paragraph.
• Tags drive the badges: New, Back in stock. These are sample tags, not sales claims.
• Each product has one "complete the look" pairing from another collection.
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
Phase plan
The build runs in 9 phases, each on its own branch with a Vercel preview you check on your phone before saying "merge". Phase 1 already shows real motion, so you react to it early instead of imagining it.
Phase
Build
You check on your phone
Needs from you
0. Foundations
New repo, Next.js and TypeScript, design tokens, motion.ts, handoff docs (CLAUDE.md, DESIGN.md, MOTION.md, BUILD-PLAN.md), typed product data for all 8 products with placeholder images, Vercel deploy, noindex
The public link opens with no password in a private tab
Create the empty repo and connect Vercel
1. Home
Full-screen hero with load and scroll motion, glass chips, collections bento with side-in tiles, new arrivals row, marquee, footer wordmark, header behaviour
Hero fills the first screen, tiles slide from the sides, scrolling stays smooth
Batch 1 images (can arrive later)
2. Collections
Collection pages, product card system, side-in grid, filters, sort, mobile filter sheet, page-change wipe
Filters and sorting, cards animate once, wipe feels quick
None
3. Product page
Gallery with zoom, colour dots, size picker, size guide, fit note, materials and care, sticky buy bar
Swiping the gallery, size pop, sticky bar
Batch 2 images (can arrive later)
4. Cart and checkout
Cart drawer, fly-to-cart, cart page, free-shipping bar, 3-step concept checkout, confirmation
Add to bag feel, drawer, checkout on a small phone
None
5. Reviews
Rating summary, list, sort, filter, fit meter, review form, sample reviews for all 8 products, sample label
Reviews read as real but are clearly labelled
None
6. Signature scenes
Pinned materials story, about and craft page, size guide page, utility pages, 404, search overlay, favourites
The pinned section on a phone, search
Batch 2 close-ups
7. Images and polish
Real images swapped in, AVIF and WebP, performance pass, accessibility pass, reduced motion, Safari and Android checks
Real device test on your phone
Remaining images
8. Launch
Concept notices, noindex check, README, PageSpeed run on production, a case-study entry for Ecom Elevate /work
Final walk-through
Your final approval
Working rules (the same as the portfolio)
1.  One branch per phase, never merged until you say "merge"; merges are fast-forward with no force-push.
2.  After each merge, production is verified from the command line against a saved copy; a rollback commit is named every time.
3.  No new dependencies without a stated reason (GSAP is the planned exception).
4.  No local Lighthouse on battery; PageSpeed Insights on production only.
5.  axe finds 0 violations; no horizontal overflow at 320, 390, 768 and 1440; layout shift 0.
6.  Every server or browser the tool starts is stopped and confirmed gone.
7.  Reports list what was chosen differently and what could not be verified.
Order of work for you
• Now: start generating Batch 1 images with the prompt template.
• Phase 0: create the repo and connect Vercel (steps given in that phase's prompt).
• From Phase 1 on: check the preview on your phone, send the report and screenshots, then say "merge".
Decisions and open items
Decided
• Brand: Halden; men's mature casual suede footwear; 3 collections, 8 products.
• Custom Next.js front end, public, on https://halden.ecomelevatehq.com with the free vercel.app address as the fallback.
• Palette: oatmeal, sand, stone, cork, espresso, umber, one cognac accent. Serif headings with a clean sans.
• Hero is full-screen on phones; product cards slide in from the sides on scroll; collections use a tinted bento.
• Motion: four layers, shared timing tokens, GSAP for scroll scenes, strict rules for reduced motion and performance.
• Reviews are fully built and labelled as sample content; no review markup; site is noindex.
• References used for principles only: atoms.com (card system, restraint), a sage-and-cream sneaker layout (hero panel, glass chips, card anatomy), an orange sneaker layout (floating angled hero shoe, tinted category tiles).
Open
Item
When it is settled
Exact serif and sans pairing
Phase 0, from three rendered pairings
GSAP licence terms and a final check on smooth-scroll use
Before the Phase 1 install
Repo name and Vercel project name
Phase 0
Image generation tool and how the first Batch 1 images look
Before Phase 1 is reviewed
Whether to add a journal page
After Phase 6