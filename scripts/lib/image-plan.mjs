// Every image file name the code can request (src/lib/images.ts), as public/ paths
// without extension, grouped as the image brief's Batch 1 and Batch 2 shot lists,
// plus the names the code requests outside both batches.
const { products, primaryColour } = await import("@/data/products");
const { collections } = await import("@/data/collections");
const { collectionPageHandles } = await import("@/data/handles");

export const MATERIALS = [
  { name: "suede", label: "Suede close-up" },
  { name: "stitching", label: "Stitching close-up" },
  { name: "sole", label: "Sole cross-section" },
];

const VIEWS = ["side", "pair", "detail"];
const HERO = { handle: "ashby", colour: "stone" };

/** Every base the image helpers can build: product views, hero, collections (incl. "all"), materials. */
export function allImageBases() {
  return [
    `products/${HERO.handle}-${HERO.colour}-hero`,
    ...products.flatMap((p) => p.colours.flatMap((c) => VIEWS.map((v) => `products/${p.handle}-${c.handle}-${v}`))),
    ...collectionPageHandles.map((handle) => `collections/${handle}`),
    ...MATERIALS.map((m) => `materials/${m.name}`),
  ];
}

export function imagePlan() {
  const batch1 = [
    { group: "Hero shoe", base: `products/${HERO.handle}-${HERO.colour}-hero`, note: "transparent cut-out" },
    ...products.map((p) => ({ group: "Product card (side, primary colour)", base: `products/${p.handle}-${primaryColour(p)}-side` })),
    ...collections.map((c) => ({ group: "Collection tile", base: `collections/${c.handle}` })),
  ];
  const batch2 = [
    ...products.flatMap((p) =>
      p.colours.slice(1).map((c) => ({ group: "1. Other colourways, side", base: `products/${p.handle}-${c.handle}-side` })),
    ),
    ...products.flatMap((p) => p.colours.map((c) => ({ group: "2. Pair, top-down", base: `products/${p.handle}-${c.handle}-pair` }))),
    ...products.map((p) => ({ group: "3. Detail close-up (primary colour)", base: `products/${p.handle}-${primaryColour(p)}-detail` })),
    ...MATERIALS.map((m) => ({ group: "4. Materials story", base: `materials/${m.name}`, note: "not rendered until Phase 6" })),
  ];
  // Whatever the code can request that neither batch lists, derived so nothing is missed.
  const listed = new Set([...batch1, ...batch2].map((item) => item.base));
  const outside = allImageBases()
    .filter((base) => !listed.has(base))
    .map((base) => ({
      group: base.endsWith("-detail")
        ? "Detail close-up (other colourways)"
        : base.startsWith("collections/")
          ? "Collection banner"
          : "Other",
      base,
      note: base === "collections/all" ? "/collections/all banner" : undefined,
    }))
    .sort((a, b) => a.group.localeCompare(b.group));
  return { batch1, batch2, outside };
}
