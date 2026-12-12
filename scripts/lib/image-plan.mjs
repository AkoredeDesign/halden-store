// The image brief's shot lists (Batch 1 and Batch 2), as public/ paths without extension.
const { products, primaryColour } = await import("@/data/products");
const { collections } = await import("@/data/collections");

export const MATERIALS = [
  { name: "suede", label: "Suede close-up" },
  { name: "stitching", label: "Stitching close-up" },
  { name: "sole", label: "Sole cross-section" },
];

export function imagePlan() {
  const hero = products.find((p) => p.handle === "ashby");
  const batch1 = [
    { group: "Hero shoe", base: `products/${hero.handle}-stone-hero`, note: "transparent cut-out" },
    ...products.map((p) => ({ group: "Product card (side, primary colour)", base: `products/${p.handle}-${primaryColour(p)}-side` })),
    ...collections.map((c) => ({ group: "Collection tile", base: `collections/${c.handle}` })),
  ];
  const batch2 = [
    ...products.flatMap((p) =>
      p.colours.slice(1).map((c) => ({ group: "1. Other colourways, side", base: `products/${p.handle}-${c.handle}-side` })),
    ),
    ...products.flatMap((p) => p.colours.map((c) => ({ group: "2. Pair, top-down", base: `products/${p.handle}-${c.handle}-pair` }))),
    ...products.map((p) => ({ group: "3. Detail close-up (primary colour)", base: `products/${p.handle}-${primaryColour(p)}-detail` })),
    ...MATERIALS.map((m) => ({ group: "4. Materials story", base: `materials/${m.name}` })),
  ];
  return { batch1, batch2 };
}
