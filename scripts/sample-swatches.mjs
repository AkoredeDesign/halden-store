// npm run sample:swatches [-- --preview=<file.png>]
// Prints the colour-dot token of every colourway, sampled from its side photo
// (Phase 8a): the per-channel median of the suede inside the outlines below, which follow
// the visible upper and leave out the sole, laces, leather parts, buckles and
// background. Copy the lines into src/styles/tokens.css by hand. The generic
// stone, sand and espresso (the filter dots) are the median of their products.
// --preview draws the outlines and the sampled colour on the photos, to check them.
import path from "node:path";
import sharp from "sharp";
import { root } from "./lib/tokens.mjs";

const { products } = await import("@/data/products");

/** The part of the 2000 x 2500 side photo with the shoe; outline points are in its quarter-size pixels. */
const VIEW = { left: 150, top: 600, width: 1700, height: 900 };
const OUTLINES = {
  ashby: ["40,164 62,143 112,126 104,166", "140,140 248,84 300,108 318,126 380,130 383,166 118,166"],
  calder: ["40,158 62,138 112,124 108,160", "140,132 238,84 262,100 318,106 350,90 372,96 374,160 115,160"],
  merrow: ["40,168 64,148 118,132 152,142 182,168", "232,108 262,92 290,108 340,110 372,92 384,110 390,168 312,168"],
  ellis: ["90,132 148,104 150,125 140,136 90,138", "42,160 56,148 140,150 165,158 165,164 44,164", "222,128 380,90 392,100 393,162 220,162"],
  soren: ["60,140 130,118 200,85 212,100 205,130 150,145", "35,165 50,150 140,158 215,140 375,90 378,170 60,170"],
  quay: ["60,132 120,110 195,75 208,90 195,118 130,135", "50,150 140,146 215,126 365,92 376,110 376,155 50,156"],
  marlo: ["175,145 240,135 262,148 305,152 315,185 165,185"],
  tobin: ["35,180 38,150 90,125 175,100 180,125 225,150 250,170 318,172 322,182"],
};

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const hex = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

const shapes = (outlines, style) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${VIEW.width}" height="${VIEW.height}" viewBox="0 0 425 225">${outlines.map((points) => `<polygon points="${points}" ${style}/>`).join("")}</svg>`;

async function sample(file, outlines) {
  const photo = await sharp(file).extract(VIEW).removeAlpha().raw().toBuffer();
  const mask = await sharp(Buffer.from(shapes(outlines, 'fill="white"'))).ensureAlpha().extractChannel(3).raw().toBuffer();
  const channels = [[], [], []];
  for (let i = 0; i < mask.length; i += 1) if (mask[i] === 255) for (const c of [0, 1, 2]) channels[c].push(photo[i * 3 + c]);
  return channels.map(median);
}

const preview = process.argv.find((arg) => arg.startsWith("--preview="))?.slice("--preview=".length);
const tiles = [];
const byColour = { stone: [], sand: [], espresso: [] };
for (const product of products) {
  for (const { handle: colour } of product.colours) {
    const file = path.join(root, "public", "products", `${product.handle}-${colour}-side.webp`);
    const rgb = await sample(file, OUTLINES[product.handle]);
    byColour[colour].push(rgb);
    console.log(`  --color-swatch-${product.handle}-${colour}: ${hex(rgb)};`);
    if (preview) {
      const dot = `<circle cx="385" cy="40" r="28" fill="${hex(rgb)}"/></svg>`;
      const overlay = shapes(OUTLINES[product.handle], 'fill="none" stroke="red"').replace("</svg>", dot);
      const marked = await sharp(file).extract(VIEW).composite([{ input: Buffer.from(overlay) }]).png().toBuffer();
      tiles.push(await sharp(marked).resize(425).png().toBuffer());
    }
  }
}
for (const [colour, list] of Object.entries(byColour)) {
  console.log(`  --color-swatch-${colour}: ${hex([0, 1, 2].map((i) => median(list.map((rgb) => rgb[i]))))};`);
}
if (preview) {
  const rows = Math.ceil(tiles.length / 4);
  await sharp({ create: { width: 1700, height: rows * 225, channels: 3, background: "white" } })
    .composite(tiles.map((input, i) => ({ input, left: (i % 4) * 425, top: Math.floor(i / 4) * 225 })))
    .png()
    .toFile(preview);
}
