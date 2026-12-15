// npm run images:prepare [-- --dry-run]
// Turns the source photos in image-source/ into the WebP files the site reads
// (public/products, public/collections, public/materials), named as
// src/lib/images.ts expects. Phase 7 prep. Uses sharp, which Next.js ships
// (no extra dependency). image-source/ is git-ignored and never written to.
//
// Input, lower-case names only, png, jpg, jpeg or webp:
//   image-source/<product>-<colour>-<view>.<ext>  (or image-source/products/...)
//   image-source/collections/<handle>.<ext>
//   image-source/materials/<suede|stitching|sole>.<ext>
// Rules by type (background = per-channel median of the 20 px border):
//   side    subject found against the background, scaled to 75% of the width,
//           centred slightly above the middle of a 2000 x 2500 background canvas
//   pair    the same, subject height 70% of the canvas height
//   detail  centre cover-crop to 4:5, 2000 x 2500
//   hero    needs a real alpha channel (fails otherwise); trimmed, 80% of the
//           width, centred on a transparent 2000 x 2500 canvas; edge fringe report
//   collections  1:1, 2000 x 2000
//   materials    suede and stitching as detail; sole 3:2, 3000 x 2000
// Warnings: upscaling above 1.5x, ratios, a background more than 6 levels from
// its group's median in any channel. --dry-run encodes in memory and prints the
// table without writing anything.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { allImageBases } from "./lib/image-plan.mjs";
import { root } from "./lib/tokens.mjs";

const DRY_RUN = process.argv.includes("--dry-run");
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
const ALPHA_THRESHOLD = 8;
const FRINGE_ALPHA = { min: 16, max: 239 };
const FRINGE_LIGHT = 200;
const OPAQUE = { r: 255, g: 255, b: 255 };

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
    let n = 0;
    const sum = { r: 0, g: 0, b: 0 };
    for (let i = 0; i < raw.data.length; i += 4) {
      const a = raw.data[i + 3];
      if (a >= FRINGE_ALPHA.min && a <= FRINGE_ALPHA.max) {
        n += 1;
        sum.r += raw.data[i];
        sum.g += raw.data[i + 1];
        sum.b += raw.data[i + 2];
      }
    }
    if (n === 0) warn("edge: no semi-transparent pixels (hard cut-out edge)");
    else {
      const avg = { r: Math.round(sum.r / n), g: Math.round(sum.g / n), b: Math.round(sum.b / n) };
      const light = Math.min(avg.r, avg.g, avg.b) >= FRINGE_LIGHT;
      warn(`edge fringe average ${fmtColour(avg)} over ${n} px${light ? ": looks like a white fringe" : ""}`);
    }
    const layer = await placeSubject(raw, box, scale, PORTRAIT, PORTRAIT.width / 2, PORTRAIT.height / 2);
    pipeline = sharp({ create: { ...PORTRAIT, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([layer]);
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
      const layer = await placeSubject(raw, box, scale, PORTRAIT, PORTRAIT.width / 2, PORTRAIT.height * OPTICAL_CENTRE);
      pipeline = sharp({ create: { ...PORTRAIT, channels: 3, background: bg } }).composite([layer]);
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

const files = listSources();
console.log(`images:prepare${DRY_RUN ? " (dry run: nothing is written)" : ""}: ${files.length} source file${files.length === 1 ? "" : "s"} in image-source/`);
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
if (!DRY_RUN && rows.some((r) => !r.failed)) console.log("Run `npm run dev` or `npm run build` to refresh the image list (scripts/scan-images.mjs).");
process.exit(rows.some((r) => r.failed) ? 1 : 0);
