// npm run generate:brand
// Draws the app icons and the share image from code (Phase 8a). Colours come
// from src/styles/tokens.css and the fonts are the site's own files, read from
// the production build (run `npm run build` first; next/font downloads them
// there). No stock art. Run it again only when the mark, the hero photo or the
// headline changes; the results are committed. Writes to src/app/, where Next
// adds the <head> tags itself:
//   icon.svg             the H as an outline on a rounded oatmeal tile
//   favicon.ico          16 and 32 px
//   apple-icon.png       180 px, full bleed (iOS rounds the corners)
//   manifest.webmanifest theme and background colour
//   opengraph-image.jpg  1200 x 630 (and its .alt.txt)
// The H is Cormorant Garamond 500, the wordmark font. Its thin strokes are under
// one pixel at 16 px, so the icons add a stroke round the outline (ICON_WEIGHT).
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { readTokens, resolveToken, root } from "./lib/tokens.mjs";

// fontkit ships inside Next (next/font uses it), so no new dependency.
const openFont = createRequire(import.meta.url)("next/dist/compiled/@next/font/dist/fontkit").default;

const APP = path.join(root, "src", "app");
const MEDIA = path.join(root, ".next", "static", "media");
const tokens = readTokens();
const oatmeal = resolveToken(tokens, "--color-page");
const espresso = resolveToken(tokens, "--color-text");
const umber = resolveToken(tokens, "--color-text-muted");

const ICON = 64;
const ICON_CAP = 0.66; // cap height, share of the tile
const ICON_WEIGHT = 26; // extra stroke, font units (1000 per em)
const ICON_RADIUS = 14;

const SHARE = { width: 1200, height: 630 };
const HEADLINE = "Soft suede, made to wear in.";
const NOTE = "Concept store by Ecom Elevate";

/** The latin file of a family in the build output. */
function findFont(family) {
  if (!existsSync(MEDIA)) throw new Error("No production build found. Run `npm run build` first.");
  for (const name of readdirSync(MEDIA).filter((file) => file.endsWith(".woff2"))) {
    const data = readFileSync(path.join(MEDIA, name));
    const font = openFont(data);
    if (font.familyName.startsWith(family) && font.hasGlyphForCodePoint("H".codePointAt(0))) return { data, font };
  }
  throw new Error(`${family} is not in the build output.`);
}

const serif = findFont("Cormorant Garamond");
const sans = findFont("Plus Jakarta Sans");

function iconSvg(radius) {
  const [glyph] = serif.font.layout("H").glyphs;
  const { minX, maxX, maxY } = glyph.bbox;
  const scale = (ICON * ICON_CAP) / maxY;
  const x = (ICON - (minX + maxX) * scale) / 2;
  const y = (ICON + maxY * scale) / 2;
  const round = (n) => Number(n.toFixed(4));
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ICON} ${ICON}">`,
    `<rect width="${ICON}" height="${ICON}" rx="${radius}" fill="${oatmeal}"/>`,
    `<path transform="translate(${round(x)} ${round(y)}) scale(${round(scale)} ${round(-scale)})" fill="${espresso}" stroke="${espresso}" stroke-width="${ICON_WEIGHT}" d="${glyph.path.toSVG()}"/>`,
    "</svg>\n",
  ].join("");
}

const raster = (svg, size) =>
  sharp(Buffer.from(svg), { density: (72 * size * 4) / ICON })
    .resize(size, size)
    .png()
    .toBuffer();

/** An .ico holding PNG images (read by every current browser). */
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, index) => {
    const at = 6 + 16 * index;
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.data)]);
}

const dataUrl = (type, data) => `data:${type};base64,${data.toString("base64")}`;

async function shareImage() {
  const shoe = readFileSync(path.join(root, "public", "products", "ashby-stone-hero.webp"));
  const html = `<!doctype html><style>
    @font-face { font-family: Wordmark; src: url(${dataUrl("font/woff2", serif.data)}); }
    @font-face { font-family: Text; font-weight: 200 800; src: url(${dataUrl("font/woff2", sans.data)}); }
    * { margin: 0; }
    body { position: relative; width: ${SHARE.width}px; height: ${SHARE.height}px; overflow: hidden; background: ${oatmeal}; color: ${espresso}; }
    p { position: absolute; left: 64px; white-space: nowrap; }
    .word { top: 26px; font: 500 272px/1 Wordmark; letter-spacing: 0; }
    img { position: absolute; left: 566px; top: 3px; width: 620px; transform: rotate(-6deg); }
    .line { bottom: 126px; white-space: normal; width: 400px; font: 500 48px/1.12 Text; letter-spacing: -0.03em; }
    .note { bottom: 64px; color: ${umber}; font: 400 22px/1.4 Text; }
  </style><p class="word">HALDEN</p><img src="${dataUrl("image/webp", shoe)}"><p class="line">${HEADLINE}</p><p class="note">${NOTE}</p>`;
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({ viewport: SHARE });
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    return await sharp(await page.screenshot()).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
  } finally {
    await browser.close();
  }
}

const tile = iconSvg(ICON_RADIUS);
const files = {
  "icon.svg": tile,
  "favicon.ico": ico([
    { size: 16, data: await raster(tile, 16) },
    { size: 32, data: await raster(tile, 32) },
  ]),
  "apple-icon.png": await raster(iconSvg(0), 180),
  "manifest.webmanifest": `${JSON.stringify(
    {
      name: "Halden, a concept store by Ecom Elevate",
      short_name: "Halden",
      start_url: "/",
      display: "browser",
      theme_color: oatmeal,
      background_color: oatmeal,
      icons: [
        { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
        { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
      ],
    },
    null,
    2,
  )}\n`,
  "opengraph-image.jpg": await shareImage(),
  "opengraph-image.alt.txt": `The Ashby court shoe in stone suede in front of the word HALDEN. ${HEADLINE} ${NOTE}.`,
};
for (const [name, data] of Object.entries(files)) {
  writeFileSync(path.join(APP, name), data);
  console.log(`src/app/${name}  ${(Buffer.byteLength(data) / 1024).toFixed(1)} kB`);
}
