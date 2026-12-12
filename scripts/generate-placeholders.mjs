// npm run generate:placeholders
// Writes neutral 4:5 SVG placeholders to public/placeholders/: one per product,
// colour and view (side, pair, detail), plus the hero shoe, collection tiles
// and materials story panels. Colours are read from src/styles/tokens.css.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { MATERIALS } from "./lib/image-plan.mjs";
import { readTokens, resolveToken, root } from "./lib/tokens.mjs";

const { products, primaryColour } = await import("@/data/products");
const { collections } = await import("@/data/collections");

const tokens = readTokens();
const t = (name) => resolveToken(tokens, name);
const colour = {
  text: t("--color-text"),
  muted: t("--color-text-muted"),
  page: t("--color-page"),
  surface: t("--color-surface"),
  shoe: { stone: t("--palette-stone"), sand: t("--palette-sand"), espresso: t("--palette-espresso") },
  tile: {
    court: t("--color-tile-court"),
    loafer: t("--color-tile-loafer"),
    cork: t("--color-tile-cork"),
    all: t("--color-tile-all"),
  },
};

const W = 800;
const H = 1000;
const outDir = path.join(root, "public", "placeholders");

const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function sideShoe(fill, transform = "") {
  return `<g${transform ? ` transform="${transform}"` : ""}>
    <ellipse cx="418" cy="652" rx="300" ry="18" fill="${colour.text}" opacity="0.08"/>
    <path d="M150 600C150 560 175 540 230 532C300 522 360 505 420 470C450 452 470 420 500 405C540 388 600 385 640 392C668 398 680 430 682 470L688 600Z" fill="${fill}" stroke="${colour.muted}" stroke-opacity="0.35" stroke-width="3"/>
    <rect x="140" y="596" width="556" height="44" rx="22" fill="${colour.page}" stroke="${colour.muted}" stroke-opacity="0.35" stroke-width="3"/>
  </g>`;
}

function pairShoes(fill) {
  const one = (cx, rotate) => `<g transform="rotate(${rotate} ${cx} 520)">
      <ellipse cx="${cx}" cy="520" rx="92" ry="250" fill="${fill}" stroke="${colour.muted}" stroke-opacity="0.35" stroke-width="3"/>
      <ellipse cx="${cx}" cy="600" rx="48" ry="84" fill="${colour.text}" opacity="0.12"/>
    </g>`;
  return `<ellipse cx="400" cy="790" rx="260" ry="16" fill="${colour.text}" opacity="0.08"/>${one(296, -4)}${one(504, 4)}`;
}

function detail(fill) {
  return `<circle cx="400" cy="480" r="260" fill="${fill}" stroke="${colour.muted}" stroke-opacity="0.35" stroke-width="3"/>
    <circle cx="400" cy="480" r="200" fill="none" stroke="${colour.muted}" stroke-opacity="0.6" stroke-width="4" stroke-dasharray="14 12"/>`;
}

function svg({ title, background, art, label, sublabel }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escape(title)}">
  <title>${escape(title)}</title>
  ${background ? `<rect width="${W}" height="${H}" fill="${background}"/>` : ""}
  ${art}
  <text x="400" y="872" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="48" fill="${colour.text}">${escape(label)}</text>
  <text x="400" y="918" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="24" letter-spacing="1" fill="${colour.muted}">${escape(sublabel)}</text>
</svg>
`;
}

mkdirSync(outDir, { recursive: true });
for (const name of readdirSync(outDir)) {
  if (name.endsWith(".svg")) rmSync(path.join(outDir, name));
}

let count = 0;
const write = (name, content) => {
  writeFileSync(path.join(outDir, `${name}.svg`), content);
  count += 1;
};

for (const product of products) {
  const tile = colour.tile[product.collection];
  for (const c of product.colours) {
    const fill = colour.shoe[c.handle];
    const views = {
      side: sideShoe(fill),
      pair: pairShoes(fill),
      detail: detail(fill),
    };
    for (const [view, art] of Object.entries(views)) {
      write(
        `${product.handle}-${c.handle}-${view}`,
        svg({
          title: `Placeholder: ${product.title} in ${c.name}, ${view}`,
          background: tile,
          art,
          label: product.title,
          sublabel: `${c.name} · ${view} · placeholder`,
        }),
      );
    }
  }
}

// Hero shoe: Ashby in Stone, tilted about 20 degrees, transparent background.
write(
  "ashby-stone-hero",
  svg({
    title: "Placeholder: Ashby in Stone, hero",
    background: "",
    art: sideShoe(colour.shoe.stone, "rotate(-20 418 560)"),
    label: "Ashby",
    sublabel: "Stone · hero · placeholder",
  }),
);

for (const collection of collections) {
  const first = products.find((p) => p.handle === collection.productHandles[0]);
  write(
    `collection-${collection.handle}`,
    svg({
      title: `Placeholder: ${collection.title} collection tile`,
      background: colour.tile[collection.handle],
      art: sideShoe(colour.shoe[primaryColour(first)]),
      label: collection.title,
      sublabel: "collection · placeholder",
    }),
  );
}

// The /collections/all banner (Phase 2): not in the brief's image batches; a real
// public/collections/all.<ext> is optional.
write(
  "collection-all",
  svg({
    title: "Placeholder: all shoes",
    background: colour.tile.all,
    art: sideShoe(colour.shoe.sand, "translate(-40 0) scale(0.9)") + sideShoe(colour.shoe.espresso, "translate(120 60) scale(0.8)"),
    label: "All shoes",
    sublabel: "collection · placeholder",
  }),
);

for (const material of MATERIALS) {
  write(
    `materials-${material.name}`,
    svg({
      title: `Placeholder: ${material.label}`,
      background: colour.surface,
      art: detail(colour.page),
      label: material.label,
      sublabel: "materials · placeholder",
    }),
  );
}

console.log(`generate-placeholders: wrote ${count} SVG files to public/placeholders/.`);
