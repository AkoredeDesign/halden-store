// npm run images:prepare [-- --dry-run] [--only=<part of a source name>]
// Turns the source photos in image-source/ into the WebP files the site reads
// (public/products, public/collections, public/materials), named as
// src/lib/images.ts expects. Phase 7. Uses sharp, a pinned devDependency
// (build-time only; the site never loads it). image-source/ is git-ignored and
// never written to.
//
// Input, lower-case names only, png, jpg, jpeg or webp:
//   image-source/<product>-<colour>-<view>.<ext>  (or image-source/products/...)
//   image-source/collections/<handle>.<ext>
//   image-source/materials/<suede|stitching|sole>.<ext>
// Rules by type (background = per-channel median of the 20 px border):
//   side    subject found against the background and scaled to 75% of the
//           width; the WHOLE source is placed on a 2000 x 2500 canvas with the
//           subject centred slightly above the middle. A source larger than the
//           canvas is cropped; a smaller one is extended by repeating its edge
//           pixels, blurred, with a soft 5% transition over the source edge and
//           an easing to the border colour further out (no flat fill, no seam)
//   pair    the same, subject height 70% of the canvas height
//   detail  centre cover-crop to 4:5, 2000 x 2500
//   hero    needs a real alpha channel (fails otherwise); trimmed, 80% of the
//           width, centred on a transparent 2000 x 2500 canvas; edge fringe report.
//           Edge clean-up on the canvas (Phase 7b step 4, the shoe now sits over
//           the dark wordmark): the alpha edge is eroded about 1.5 px (3 x 3
//           minimum) and softened (gaussian, sigma 0.6, never past the eroded
//           edge's source), and the colour of every pixel within 3 px of the edge
//           is replaced by colour pulled outwards from the opaque interior, so no
//           light fringe from the original background is left. Reported after.
//   collections  1:1, 2000 x 2000
//   materials    suede and stitching as detail; sole 3:2, 3000 x 2000
// Warnings: upscaling above 1.5x, ratios, a background more than 6 levels from
// its group's median in any channel, a subject touching the source frame, and a
// seam step over 2 levels. After the table: the 5 worst seam scores (largest
// mean brightness step across an extended source edge, side and pair views).
// --dry-run encodes in memory and prints the table without writing anything.
// --only=<text> prepares only the sources whose path contains <text>.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { allImageBases } from "./lib/image-plan.mjs";
import { root } from "./lib/tokens.mjs";

const DRY_RUN = process.argv.includes("--dry-run");
const ONLY = process.argv.find((arg) => arg.startsWith("--only="))?.slice("--only=".length) ?? "";
const SOURCE = path.join(root, "image-source");
const PUBLIC = path.join(root, "public");
const INPUT_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const SUBFOLDERS = ["", "products", "collections", "materials"];

const QUALITY = 88;
const BORDER = 20;
const PORTRAIT = { width: 2000, height: 2500 };
const SQUARE = { width: 2000, height: 2000 };
const LANDSCAPE = { width: 3000, height: 2000 };
const SIDE_SHARE_OF_WIDTH = 0.75;
const PAIR_SHARE_OF_HEIGHT = 0.7;
const HERO_SHARE_OF_WIDTH = 0.8;
const MAX_SUBJECT_SHARE = 0.9; // a subject never fills more than 90% of the other side
const OPTICAL_CENTRE = 0.46; // subject centre, as a share of the canvas height
const MAX_UPSCALE = 1.5;
const RATIO_TOLERANCE = 0.1;
const BACKGROUND_TOLERANCE = 6;
const SUBJECT_THRESHOLD = 18; // levels from the background that count as subject
const SUBJECT_MIN_SHARE = 0.002; // a row or column needs this share of subject pixels
const SUBJECT_MARGIN = 0.05; // context kept around the subject box, as a share of it
const FEATHER_SHARE = 0.05; // soft transition over an extended source edge, share of the canvas's shorter side
const EXTENSION_BLUR = 0.03; // blur sigma of the extended area, share of the canvas's shorter side
const BLUR_STEP = 8; // the extension blur runs on a 1/8 size copy
const EXTENSION_FADE = 0.2; // outside the source, the extension eases to the border colour over this share of the shorter side
const SEAM_BAND = 4; // px each side of a source edge compared by the seam score
const SEAM_SEGMENT = 24; // px run along the edge per comparison
const SEAM_TARGET = 2; // levels; a larger step is a warning
const ALPHA_THRESHOLD = 8;
const FRINGE_ALPHA = { min: 16, max: 239 };
const FRINGE_LIGHT = 200;
const OPAQUE = { r: 255, g: 255, b: 255 };
const EDGE_SOFTEN_SIGMA = 0.6; // after the 3 x 3 erosion (about 1.4 px)
const EDGE_BAND = 3; // px from the edge whose colour is replaced by the interior's

const known = new Set(allImageBases());
const rows = [];
const backgrounds = [];

function listSources() {
  if (!existsSync(SOURCE)) return [];
  const files = [];
  for (const sub of SUBFOLDERS) {
    const dir = path.join(SOURCE, sub);
    if (!existsSync(dir) || !statSync(dir).isDirectory()) continue;
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isFile() && !name.startsWith(".")) files.push({ sub, name, full });
    }
  }
  return files;
}

/** The output base (public path without extension) and the rule for a source file. */
function classify({ sub, name }) {
  const ext = path.extname(name);
  const stem = name.slice(0, -ext.length);
  if (!INPUT_EXTENSIONS.has(ext.toLowerCase())) return { error: "not png, jpg, jpeg or webp" };
  if (name !== name.toLowerCase()) return { error: "name must be lower case" };
  if (sub === "collections") return { base: `collections/${stem}`, rule: "collection" };
  if (sub === "materials") return { base: `materials/${stem}`, rule: stem === "sole" ? "sole" : "detail" };
  const view = /-(side|pair|detail|hero)$/.exec(stem)?.[1];
  if (!view) return { error: "product names end in -side, -pair, -detail or -hero" };
  return { base: `products/${stem}`, rule: view };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/** Per-channel median of the outer BORDER px of an RGBA raw image. */
function borderColour({ data, width, height }) {
  const channels = [[], [], []];
  const band = Math.min(BORDER, Math.floor(width / 2), Math.floor(height / 2));
  for (let y = 0; y < height; y += 1) {
    const edgeRow = y < band || y >= height - band;
    for (let x = 0; x < width; x += 1) {
      if (!edgeRow && x >= band && x < width - band) x = width - band; // skip the inside of the row
      const i = (y * width + x) * 4;
      channels[0].push(data[i]);
      channels[1].push(data[i + 1]);
      channels[2].push(data[i + 2]);
    }
  }
  return { r: median(channels[0]), g: median(channels[1]), b: median(channels[2]) };
}

/** Bounding box of the pixels that pass `isSubject`, ignoring sparse noise. */
function subjectBox({ data, width, height }, isSubject) {
  const rowCounts = new Uint32Array(height);
  const colCounts = new Uint32Array(width);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (isSubject(data, (y * width + x) * 4)) {
        rowCounts[y] += 1;
        colCounts[x] += 1;
      }
    }
  }
  const minInRow = Math.max(2, Math.round(width * SUBJECT_MIN_SHARE));
  const minInCol = Math.max(2, Math.round(height * SUBJECT_MIN_SHARE));
  const first = (counts, min) => counts.findIndex((c) => c >= min);
  const last = (counts, min) => counts.length - 1 - [...counts].reverse().findIndex((c) => c >= min);
  const top = first(rowCounts, minInRow);
  const left = first(colCounts, minInCol);
  if (top < 0 || left < 0) return null;
  const bottom = last(rowCounts, minInRow);
  const right = last(colCounts, minInCol);
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

const differsFrom = (bg) => (data, i) =>
  Math.max(Math.abs(data[i] - bg.r), Math.abs(data[i + 1] - bg.g), Math.abs(data[i + 2] - bg.b)) > SUBJECT_THRESHOLD;
const visible = (data, i) => data[i + 3] > ALPHA_THRESHOLD;

/**
 * Places the subject box at `scale` with its centre at (cx, cy) on the canvas,
 * keeping a margin of the source around it. Returns a composite layer.
 */
async function placeSubject(raw, box, scale, canvas, cx, cy) {
  const mx = Math.round(box.width * SUBJECT_MARGIN);
  const my = Math.round(box.height * SUBJECT_MARGIN);
  // Canvas position of the box's top-left corner.
  const boxLeft = cx - (box.width * scale) / 2;
  const boxTop = cy - (box.height * scale) / 2;
  // The source window that maps onto the canvas, intersected with the margin box and the image.
  const x0 = Math.max(0, box.left - mx, Math.ceil(box.left - boxLeft / scale));
  const y0 = Math.max(0, box.top - my, Math.ceil(box.top - boxTop / scale));
  const x1 = Math.min(raw.width, box.left + box.width + mx, Math.floor(box.left + (canvas.width - boxLeft) / scale));
  const y1 = Math.min(raw.height, box.top + box.height + my, Math.floor(box.top + (canvas.height - boxTop) / scale));
  const left = Math.max(0, Math.round(boxLeft + (x0 - box.left) * scale));
  const top = Math.max(0, Math.round(boxTop + (y0 - box.top) * scale));
  const width = Math.min(canvas.width - left, Math.max(1, Math.round((x1 - x0) * scale)));
  const height = Math.min(canvas.height - top, Math.max(1, Math.round((y1 - y0) * scale)));
  const input = await sharp(raw.data, { raw: { width: raw.width, height: raw.height, channels: 4 } })
    .extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 })
    .resize(width, height, { fit: "fill", kernel: "lanczos3" })
    .png()
    .toBuffer();
  return { input, left, top };
}

/**
 * Hero edge clean-up on the placed RGBA canvas (in place). 1) Erode the alpha
 * by a 3 x 3 minimum (about 1.4 px), soften it with a small gaussian, and never
 * let it grow past the original alpha. 2) De-contaminate: every pixel within
 * EDGE_BAND px (chessboard distance) of a pixel that is not fully opaque takes
 * the mean colour of its neighbours one step further inside, level by level
 * from the interior outwards, so the edge carries the shoe's own colour and
 * none of the light background it was cut from.
 */
async function cleanHeroEdge(data, width, height) {
  const n = width * height;
  const alpha = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) alpha[i] = data[i * 4 + 3];

  const eroded = new Uint8Array(n);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let min = 255;
      for (let dy = -1; dy <= 1 && min > 0; dy += 1) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) { min = 0; break; }
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx;
          const a = xx < 0 || xx >= width ? 0 : alpha[yy * width + xx];
          if (a < min) min = a;
        }
      }
      eroded[y * width + x] = min;
    }
  }
  const softened = await sharp(Buffer.from(eroded), { raw: { width, height, channels: 1 } })
    .blur(EDGE_SOFTEN_SIGMA)
    .extractChannel(0) // sharp would return 3 channels for a 1-channel raw input
    .raw()
    .toBuffer();

  // Chessboard distance (capped) from the nearest pixel that is not fully opaque.
  const cap = EDGE_BAND + 1;
  const dist = new Uint8Array(n).fill(cap);
  let frontier = [];
  for (let i = 0; i < n; i += 1) if (alpha[i] < 255) { dist[i] = 0; frontier.push(i); }
  const levels = [frontier];
  for (let d = 1; d < cap; d += 1) {
    const next = [];
    for (const i of frontier) {
      const x = i % width;
      const y = (i - x) / width;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
          const j = yy * width + xx;
          if (dist[j] === cap) { dist[j] = d; next.push(j); }
        }
      }
    }
    levels.push(next);
    frontier = next;
  }
  // From the innermost band level out to the edge: mean colour of the
  // neighbours one level further in (already clean).
  for (let d = cap - 1; d >= 0; d -= 1) {
    for (const i of levels[d]) {
      if (softened[i] === 0 && alpha[i] === 0) continue;
      const x = i % width;
      const y = (i - x) / width;
      let r = 0, g = 0, b = 0, count = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
          const j = yy * width + xx;
          if (dist[j] <= d) continue;
          r += data[j * 4];
          g += data[j * 4 + 1];
          b += data[j * 4 + 2];
          count += 1;
        }
      }
      if (count > 0) {
        data[i * 4] = Math.round(r / count);
        data[i * 4 + 1] = Math.round(g / count);
        data[i * 4 + 2] = Math.round(b / count);
        dist[i] = cap; // counts as clean for the next level out
      }
    }
  }
  for (let i = 0; i < n; i += 1) data[i * 4 + 3] = Math.min(softened[i], alpha[i]);
}

/** Mean colour of the semi-transparent edge pixels of an RGBA buffer. */
function fringe(data) {
  let n = 0;
  const sum = { r: 0, g: 0, b: 0 };
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a >= FRINGE_ALPHA.min && a <= FRINGE_ALPHA.max) {
      n += 1;
      sum.r += data[i];
      sum.g += data[i + 1];
      sum.b += data[i + 2];
    }
  }
  return n === 0 ? null : { n, avg: { r: Math.round(sum.r / n), g: Math.round(sum.g / n), b: Math.round(sum.b / n) } };
}

const luma = (data, i) => 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
const smoothstep = (edge0, edge1, x) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/**
 * Side and pair views: the WHOLE source, scaled by `scale`, with the subject
 * box centred at (cx, cy). Where the scaled source is larger than the canvas it
 * is cropped; where it is smaller, the canvas is filled by repeating the edge
 * pixels outwards (extendWith "copy"). That extension is blurred, and a soft
 * transition FEATHER_SHARE wide, centred on each extended source edge, blends
 * the sharp source into the blurred copy, so no hard line exists anywhere.
 * Further out, the extension eases to the border colour over EXTENSION_FADE,
 * so a contact shadow on a source edge fades out instead of running on.
 * Returns raw RGB pixels of the canvas and the seam score: the largest mean
 * brightness step across an extended source edge.
 */
async function placeWholeSource(raw, box, scale, canvas, cx, cy, bg) {
  const { width: W, height: H } = canvas;
  const sw = Math.max(1, Math.round(raw.width * scale));
  const sh = Math.max(1, Math.round(raw.height * scale));
  const left = Math.round(cx - ((box.left + box.width / 2) * sw) / raw.width);
  const top = Math.round(cy - ((box.top + box.height / 2) * sh) / raw.height);
  // The part of the scaled source on the canvas, in canvas pixels.
  const rect = { x0: Math.max(0, left), y0: Math.max(0, top), x1: Math.min(W, left + sw), y1: Math.min(H, top + sh) };
  if (rect.x1 <= rect.x0 || rect.y1 <= rect.y0) throw new Error("the source does not reach the canvas");
  const pad = { left: rect.x0, top: rect.y0, right: W - rect.x1, bottom: H - rect.y1 };

  const visiblePart = await sharp(raw.data, { raw: { width: raw.width, height: raw.height, channels: 4 } })
    .removeAlpha()
    .resize(sw, sh, { fit: "fill", kernel: "lanczos3" })
    .extract({ left: rect.x0 - left, top: rect.y0 - top, width: rect.x1 - rect.x0, height: rect.y1 - rect.y0 })
    .raw()
    .toBuffer();
  const extended = await sharp(visiblePart, { raw: { width: rect.x1 - rect.x0, height: rect.y1 - rect.y0, channels: 3 } })
    .extend({ ...pad, extendWith: "copy" })
    .raw()
    .toBuffer();
  // Blurred copy: a 1/BLUR_STEP size blur scaled back up (same look as a full-size blur, far cheaper).
  const small = { width: Math.round(W / BLUR_STEP), height: Math.round(H / BLUR_STEP) };
  // Separate pipelines: sharp keeps only one resize per pipeline.
  const shrunk = await sharp(extended, { raw: { width: W, height: H, channels: 3 } })
    .resize(small.width, small.height, { fit: "fill", kernel: "cubic" })
    .raw()
    .toBuffer();
  const softened = await sharp(shrunk, { raw: { ...small, channels: 3 } })
    .blur((Math.min(W, H) * EXTENSION_BLUR) / BLUR_STEP)
    .raw()
    .toBuffer();
  const blurred = await sharp(softened, { raw: { ...small, channels: 3 } })
    .resize(W, H, { fit: "fill", kernel: "cubic" })
    .raw()
    .toBuffer();

  // Weight of the sharp source: 1 inside, 0 outside, smooth across each extended edge.
  const feather = Math.min(W, H) * FEATHER_SHARE;
  const fade = Math.min(W, H) * EXTENSION_FADE;
  const target = [bg.r, bg.g, bg.b];
  const out = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y += 1) {
    const py = y + 0.5;
    const dy = Math.min(pad.top ? py - rect.y0 : Infinity, pad.bottom ? rect.y1 - py : Infinity);
    for (let x = 0; x < W; x += 1) {
      const px = x + 0.5;
      const d = Math.min(dy, pad.left ? px - rect.x0 : Infinity, pad.right ? rect.x1 - px : Infinity);
      const w = d === Infinity ? 1 : smoothstep(-feather / 2, feather / 2, d);
      const toBackground = d < 0 ? smoothstep(0, fade, -d) : 0; // outside: ease towards the border colour
      const i = (y * W + x) * 3;
      for (let c = 0; c < 3; c += 1) {
        const v = extended[i + c] * w + blurred[i + c] * (1 - w);
        out[i + c] = Math.round(v + (target[c] - v) * toBackground);
      }
    }
  }
  return { data: out, seam: seamScore(out, W, rect, pad) };
}

/**
 * Largest mean brightness step across an extended source edge: SEAM_BAND px
 * just inside against SEAM_BAND px just outside, in SEAM_SEGMENT px runs.
 */
function seamScore(data, width, rect, pad) {
  let worst = 0;
  const band = (x0, x1, y0, y1) => {
    let sum = 0;
    for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) sum += luma(data, (y * width + x) * 3);
    return sum / ((x1 - x0) * (y1 - y0));
  };
  const along = (from, to, step) => {
    for (let a = from; a + SEAM_SEGMENT <= to; a += SEAM_SEGMENT) worst = Math.max(worst, step(a));
  };
  if (pad.top) along(rect.x0, rect.x1, (a) => Math.abs(band(a, a + SEAM_SEGMENT, rect.y0, rect.y0 + SEAM_BAND) - band(a, a + SEAM_SEGMENT, rect.y0 - SEAM_BAND, rect.y0)));
  if (pad.bottom) along(rect.x0, rect.x1, (a) => Math.abs(band(a, a + SEAM_SEGMENT, rect.y1 - SEAM_BAND, rect.y1) - band(a, a + SEAM_SEGMENT, rect.y1, rect.y1 + SEAM_BAND)));
  if (pad.left) along(rect.y0, rect.y1, (a) => Math.abs(band(rect.x0, rect.x0 + SEAM_BAND, a, a + SEAM_SEGMENT) - band(rect.x0 - SEAM_BAND, rect.x0, a, a + SEAM_SEGMENT)));
  if (pad.right) along(rect.y0, rect.y1, (a) => Math.abs(band(rect.x1 - SEAM_BAND, rect.x1, a, a + SEAM_SEGMENT) - band(rect.x1, rect.x1 + SEAM_BAND, a, a + SEAM_SEGMENT)));
  return worst;
}

const ratioOff = (width, height, target) => Math.abs(width / height / (target.width / target.height) - 1);
const fmtScale = (scale) => `${scale.toFixed(2)}x`;
const fmtColour = (c) => `${c.r} ${c.g} ${c.b}`;

async function prepare(file, cls) {
  const row = { file: path.relative(SOURCE, file.full).split(path.sep).join("/"), source: "", scale: "", warnings: [], out: "", kb: 0 };
  rows.push(row);
  if (cls.error) {
    row.warnings.push(`skipped: ${cls.error}`);
    row.failed = true;
    return;
  }
  if (!known.has(cls.base)) {
    row.warnings.push(`skipped: public/${cls.base} is not a name the site requests`);
    row.failed = true;
    return;
  }
  const bytes = readFileSync(file.full); // read only; image-source/ is never written
  const meta = await sharp(bytes).metadata();
  const decoded = await sharp(bytes).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const raw = { data: decoded.data, width: decoded.info.width, height: decoded.info.height };
  row.source = `${raw.width} x ${raw.height}`;
  const warn = (text) => row.warnings.push(text);

  let pipeline;
  let alpha = false;
  if (cls.rule === "hero") {
    let transparent = false;
    if (meta.hasAlpha) for (let i = 3; i < raw.data.length; i += 4) if (raw.data[i] < 255) { transparent = true; break; }
    if (!transparent) {
      row.warnings.push(
        meta.hasAlpha ? "FAILED: hero has an alpha channel but every pixel is opaque; export a real cut-out" : "FAILED: hero needs a transparent cut-out (no alpha channel); not guessed",
      );
      row.failed = true;
      return;
    }
    const box = subjectBox(raw, visible);
    if (!box) {
      row.warnings.push("FAILED: hero is fully transparent");
      row.failed = true;
      return;
    }
    const scale = Math.min((PORTRAIT.width * HERO_SHARE_OF_WIDTH) / box.width, (PORTRAIT.height * MAX_SUBJECT_SHARE) / box.height);
    if (scale < (PORTRAIT.width * HERO_SHARE_OF_WIDTH) / box.width) warn("height-limited: subject is narrower than 80% of the width");
    row.scale = fmtScale(scale);
    if (scale > MAX_UPSCALE) warn(`upscaled ${fmtScale(scale)} (over ${MAX_UPSCALE}x)`);
    // Fringe: semi-transparent pixels next to the edge of the cut-out.
    const before = fringe(raw.data);
    if (!before) warn("edge: no semi-transparent pixels (hard cut-out edge)");
    else {
      const light = Math.min(before.avg.r, before.avg.g, before.avg.b) >= FRINGE_LIGHT;
      warn(`source edge fringe average ${fmtColour(before.avg)} over ${before.n} px${light ? ": looks like a white fringe" : ""}`);
    }
    const layer = await placeSubject(raw, box, scale, PORTRAIT, PORTRAIT.width / 2, PORTRAIT.height / 2);
    const canvas = await sharp({ create: { ...PORTRAIT, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([layer])
      .raw()
      .toBuffer();
    await cleanHeroEdge(canvas, PORTRAIT.width, PORTRAIT.height);
    const after = fringe(canvas);
    if (after) warn(`edge after clean-up: average ${fmtColour(after.avg)} over ${after.n} px`);
    pipeline = sharp(canvas, { raw: { ...PORTRAIT, channels: 4 } });
    alpha = true;
  } else {
    if (meta.hasAlpha) {
      let transparent = false;
      for (let i = 3; i < raw.data.length; i += 4) if (raw.data[i] < 255) { transparent = true; break; }
      if (transparent) {
        warn("transparency flattened onto white");
        const flat = await sharp(raw.data, { raw: { width: raw.width, height: raw.height, channels: 4 } })
          .flatten({ background: OPAQUE })
          .ensureAlpha()
          .raw()
          .toBuffer();
        raw.data = flat;
      }
    }
    const bg = borderColour(raw);
    row.background = bg;
    backgrounds.push({ row, group: cls.rule, bg });
    const source = () => sharp(raw.data, { raw: { width: raw.width, height: raw.height, channels: 4 } }).removeAlpha();

    if (cls.rule === "side" || cls.rule === "pair") {
      if (cls.rule === "pair" && raw.width > raw.height) warn("source is landscape");
      const box = subjectBox(raw, differsFrom(bg));
      if (!box) {
        row.warnings.push("FAILED: no subject found against the background");
        row.failed = true;
        return;
      }
      const wanted =
        cls.rule === "side" ? (PORTRAIT.width * SIDE_SHARE_OF_WIDTH) / box.width : (PORTRAIT.height * PAIR_SHARE_OF_HEIGHT) / box.height;
      const limit =
        cls.rule === "side" ? (PORTRAIT.height * MAX_SUBJECT_SHARE) / box.height : (PORTRAIT.width * MAX_SUBJECT_SHARE) / box.width;
      const scale = Math.min(wanted, limit);
      if (scale < wanted) warn(`${cls.rule === "side" ? "height" : "width"}-limited: subject would not fit at the target size`);
      row.scale = fmtScale(scale);
      if (scale > MAX_UPSCALE) warn(`upscaled ${fmtScale(scale)} (over ${MAX_UPSCALE}x)`);
      if (box.left === 0 || box.top === 0 || box.left + box.width === raw.width || box.top + box.height === raw.height) {
        warn("subject touches the frame edge (cropped source or uneven background)");
      }
      const placed = await placeWholeSource(raw, box, scale, PORTRAIT, PORTRAIT.width / 2, PORTRAIT.height * OPTICAL_CENTRE, bg);
      row.seam = placed.seam;
      if (placed.seam > SEAM_TARGET) warn(`seam step ${placed.seam.toFixed(1)} levels (target ${SEAM_TARGET} or less)`);
      pipeline = sharp(placed.data, { raw: { ...PORTRAIT, channels: 3 } });
    } else {
      const target = cls.rule === "collection" ? SQUARE : cls.rule === "sole" ? LANDSCAPE : PORTRAIT;
      const scale = Math.max(target.width / raw.width, target.height / raw.height);
      row.scale = fmtScale(scale);
      if (scale > MAX_UPSCALE) warn(`upscaled ${fmtScale(scale)} (over ${MAX_UPSCALE}x)`);
      if (cls.rule === "collection" && raw.width !== raw.height) warn("source is not square");
      else if (cls.rule !== "collection" && ratioOff(raw.width, raw.height, target) > RATIO_TOLERANCE) {
        warn(`ratio ${(raw.width / raw.height).toFixed(2)} is over 10% from ${target.width / 1000}:${target.height / 1000}`);
      }
      pipeline = source().resize(target.width, target.height, { fit: "cover", position: "centre", kernel: "lanczos3" });
    }
  }

  const flat = await pipeline.png().toBuffer();
  const out = await (alpha ? sharp(flat) : sharp(flat).removeAlpha())
    .webp({ quality: QUALITY, alphaQuality: 100, effort: 6 })
    .toBuffer({ resolveWithObject: true });
  row.out = `public/${cls.base}.webp`;
  row.outSize = `${out.info.width} x ${out.info.height}`;
  row.kb = out.data.length / 1024;
  if (!alpha && out.info.channels === 4) warn("output kept an alpha channel");
  const avif = path.join(PUBLIC, `${cls.base}.avif`);
  if (existsSync(avif)) warn(`public/${cls.base}.avif exists and wins over the WebP`);
  if (!DRY_RUN) {
    const target = path.join(PUBLIC, `${cls.base}.webp`);
    const insideSource = !path.relative(SOURCE, target).startsWith("..");
    if (insideSource) throw new Error("refusing to write inside image-source/");
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, out.data);
  }
}

function checkBackgrounds() {
  const groups = new Map();
  for (const item of backgrounds) groups.set(item.group, [...(groups.get(item.group) ?? []), item]);
  for (const [group, items] of groups) {
    if (items.length < 2) continue;
    const ref = { r: median(items.map((i) => i.bg.r)), g: median(items.map((i) => i.bg.g)), b: median(items.map((i) => i.bg.b)) };
    for (const item of items) {
      const diff = Math.max(Math.abs(item.bg.r - ref.r), Math.abs(item.bg.g - ref.g), Math.abs(item.bg.b - ref.b));
      if (diff > BACKGROUND_TOLERANCE) {
        item.row.warnings.push(`background ${fmtColour(item.bg)} is ${diff} levels from the ${group} median ${fmtColour(ref)}`);
      }
    }
  }
}

function printTable() {
  const head = ["File", "Source", "Scale", "Output", "kB", "Warnings"];
  const body = rows.map((r) => [
    r.file,
    r.source || "-",
    r.scale || "-",
    r.outSize ? `${r.out} (${r.outSize})` : "-",
    r.kb ? r.kb.toFixed(0) : "-",
    [r.background ? `bg ${fmtColour(r.background)}` : "", ...r.warnings].filter(Boolean).join("; ") || "-",
  ]);
  const widths = head.map((h, i) => Math.max(h.length, ...body.map((b) => (i === 5 ? 0 : b[i].length))));
  const line = (cells) => cells.map((c, i) => (i === 5 ? c : c.padEnd(widths[i]))).join("  ");
  console.log(line(head));
  console.log(line(widths.map((w, i) => "-".repeat(i === 5 ? 8 : w))));
  for (const b of body) console.log(line(b));
  const total = rows.reduce((sum, r) => sum + r.kb, 0);
  const done = rows.filter((r) => !r.failed).length;
  console.log(`\nTotal output: ${total.toFixed(0)} kB in ${done} file${done === 1 ? "" : "s"}; ${rows.length - done} skipped or failed.`);
}

const files = listSources().filter((file) => !ONLY || path.join(file.sub, file.name).split(path.sep).join("/").includes(ONLY));
console.log(`images:prepare${DRY_RUN ? " (dry run: nothing is written)" : ""}${ONLY ? ` (only "${ONLY}")` : ""}: ${files.length} source file${files.length === 1 ? "" : "s"} in image-source/`);
if (files.length === 0) {
  console.log("Nothing to do. Put source photos in image-source/ (see docs/image-recon.md, section 10).");
  process.exit(0);
}
const seen = new Set();
for (const file of files) {
  const cls = classify(file);
  if (cls.base && seen.has(cls.base)) cls.error = `a second source for public/${cls.base}.webp`;
  if (cls.base) seen.add(cls.base);
  try {
    await prepare(file, cls);
  } catch (error) {
    const row = rows.at(-1);
    row.warnings.push(`FAILED: ${error instanceof Error ? error.message : error}`);
    row.failed = true;
  }
}
checkBackgrounds();
printTable();
const seams = rows.filter((r) => r.seam !== undefined).sort((a, b) => b.seam - a.seam);
if (seams.length > 0) {
  console.log(`\nSeam score (largest brightness step across an extended source edge; target ${SEAM_TARGET} levels or less), worst 5:`);
  for (const r of seams.slice(0, 5)) console.log(`  ${r.seam.toFixed(2).padStart(5)}  ${r.file}`);
}
if (!DRY_RUN && rows.some((r) => !r.failed)) console.log("Run `npm run dev` or `npm run build` to refresh the image list (scripts/scan-images.mjs).");
process.exit(rows.some((r) => r.failed) ? 1 : 0);
