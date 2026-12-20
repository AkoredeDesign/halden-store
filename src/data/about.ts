/**
 * Copy for the About page (Phase 6a). Halden is an invented brand and a
 * concept store by Ecom Elevate: no history, founders, workshops, countries of
 * origin, awards or customer numbers. The making steps describe how a suede
 * shoe like these is generally made, as design intent, not as a claim about
 * real production. First draft in the brief's voice (PLACEHOLDERS.md).
 */
export interface CraftStep {
  title: string;
  text: string;
}

export const craftSteps: readonly CraftStep[] = [
  {
    title: "Cutting",
    text: "The upper pieces are cut from suede hides. A cutter reads each hide and keeps the nap running the same way on every piece, so the colour looks even across the shoe.",
  },
  {
    title: "Stitching the upper",
    text: "The edges are thinned where pieces overlap, then the upper is stitched together with its lining. Tonal thread keeps the seams quiet.",
  },
  {
    title: "Lasting",
    text: "The stitched upper is pulled over a last, a foot-shaped form, and held there while it takes the shape of the shoe.",
  },
  {
    title: "Attaching the sole",
    text: "A rubber sole is usually glued and stitched around its sidewall. A moulded cork footbed is bonded to its outsole.",
  },
  {
    title: "Finishing",
    text: "The last comes out and the footbed goes in. Edges are trimmed, laces or buckles are fitted, and the suede is brushed to lift the nap.",
  },
  {
    title: "Checking",
    text: "Each pair is looked over before it is boxed: even colour, straight stitching, clean sole edges and two shoes of the same size.",
  },
];

export interface MaterialFact {
  name: string;
  text: string;
  /** Where it is used in the catalogue (product names from src/data/products.ts). */
  usedIn: string;
}

export const materialFacts: readonly MaterialFact[] = [
  {
    name: "Suede",
    text: "Leather with a brushed, napped surface. Soft and breathable, it marks with water and oil, so it needs a protector spray and a soft brush.",
    usedIn: "Every upper in the catalogue.",
  },
  {
    name: "Leather lining",
    text: "Smooth leather on the inside. It lets the foot breathe and softens with wear. Soren has no lining, for a softer, closer moc.",
    usedIn: "Ellis, and the leather footbed of Soren.",
  },
  {
    name: "Gum and white rubber",
    text: "Rubber soles grip, flex and wipe clean. Gum rubber has a warm, honey tone; white rubber stays light and plain.",
    usedIn: "Gum on Ashby and Merrow, white on Calder.",
  },
  {
    name: "Cork",
    text: "A moulded cork footbed with a suede-covered top is light and gives a little under the foot. Keep it out of long soaks and away from direct heat.",
    usedIn: "Marlo and Tobin.",
  },
];

/** The closing note: what "concept store" means here. */
export const conceptPoints: readonly string[] = [
  "Halden, its shoes, prices and reviews are invented. The reviews are labelled as samples.",
  "The bag and the checkout work, but no payment is taken and no order is placed.",
  "Your bag, favourites and checkout details stay on your device, and nothing is ever submitted as an order. The search page address includes the words you search for.",
  "The product images were made for this concept. They do not show shoes you can buy.",
];
