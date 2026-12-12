// npm run check:images
// Prints which images from the brief's Batch 1 and Batch 2 shot lists exist in
// public/ and which are missing. Informational only: always exits 0.
import { existsSync } from "node:fs";
import path from "node:path";
import { imagePlan } from "./lib/image-plan.mjs";
import { root } from "./lib/tokens.mjs";

const EXTENSIONS = ["avif", "webp", "png", "jpg", "jpeg"];

function find(base) {
  for (const ext of EXTENSIONS) {
    const rel = `${base}.${ext}`;
    if (existsSync(path.join(root, "public", rel))) return rel;
  }
  return undefined;
}

try {
  const { batch1, batch2 } = imagePlan();
  for (const [title, list] of [
    ["Batch 1 (phase 1)", batch1],
    ["Batch 2 (product pages)", batch2],
  ]) {
    const found = list.filter((item) => find(item.base));
    console.log(`\n${title}: ${found.length} of ${list.length} present`);
    let group = "";
    for (const item of list) {
      if (item.group !== group) {
        group = item.group;
        console.log(`  ${group}`);
      }
      const file = find(item.base);
      const note = item.note ? ` (${item.note})` : "";
      console.log(`    ${file ? "present" : "missing"}  public/${file ?? `${item.base}.*`}${note}`);
    }
  }
  console.log("\nMissing images fall back to the SVG placeholders in public/placeholders/.");
} catch (error) {
  console.log(`check:images could not run: ${error instanceof Error ? error.message : error}`);
}
process.exit(0);
