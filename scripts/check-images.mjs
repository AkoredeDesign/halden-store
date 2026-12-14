// npm run check:images
// Prints every image file name the code can request (hero, product views,
// collections, materials), grouped by the brief's Batch 1 and Batch 2 shot lists
// and by slot, plus the names outside both batches, each as present or missing.
// Informational only: always exits 0.
import { existsSync } from "node:fs";
import path from "node:path";
import { allImageBases, imagePlan } from "./lib/image-plan.mjs";
import { root } from "./lib/tokens.mjs";

const EXTENSIONS = ["avif", "webp", "png", "jpg", "jpeg"];

function find(base) {
  for (const ext of EXTENSIONS) {
    const rel = `${base}.${ext}`;
    if (existsSync(path.join(root, "public", rel))) return rel;
  }
  return undefined;
}

function counts(list) {
  const present = list.filter((item) => find(item.base)).length;
  return `${present} present, ${list.length - present} missing (of ${list.length})`;
}

try {
  const { batch1, batch2, outside } = imagePlan();
  const sections = [
    ["Batch 1 (phase 1)", batch1],
    ["Batch 2 (product pages)", batch2],
    ["Outside both batches (requested by the code)", outside],
  ];
  for (const [title, list] of sections) {
    console.log(`\n${title}: ${counts(list)}`);
    const groups = [...new Set(list.map((item) => item.group))];
    for (const group of groups) {
      const items = list.filter((item) => item.group === group);
      console.log(`  ${group}: ${counts(items)}`);
      for (const item of items) {
        const file = find(item.base);
        const note = item.note ? ` (${item.note})` : "";
        console.log(`    ${file ? "present" : "missing"}  public/${file ?? `${item.base}.*`}${note}`);
      }
    }
  }
  const all = sections.flatMap(([, list]) => list);
  const expected = allImageBases();
  console.log(`\nAll file names the code can request: ${counts(all)}`);
  if (all.length !== expected.length || new Set(all.map((item) => item.base)).size !== expected.length) {
    console.log(`Note: the plan lists ${all.length} names but the code can request ${expected.length}; check scripts/lib/image-plan.mjs.`);
  }
  console.log("Missing images fall back to the SVG placeholders in public/placeholders/.");
} catch (error) {
  console.log(`check:images could not run: ${error instanceof Error ? error.message : error}`);
}
process.exit(0);
