// npm run check:tokens
//
// Fails (exit 1) when:
//  1. a colour (hex, rgb/hsl and friends, named colours in CSS), a raw duration
//     or a raw easing appears outside the token files;
//  2. a raw --palette-* token is used outside tokens.css and the /dev pages
//     (components use semantic tokens only);
//  3. motion tokens in tokens.css and src/lib/motion.ts differ;
//  4. a contrast pair from the brief, or a semantic pairing, breaks its rule
//     (src/lib/contrast.ts).
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { readPalette, readTokens, resolveToken, root } from "./lib/tokens.mjs";

const { motionTokens } = await import("../src/lib/motion.ts");
const { checkContrastPairs, contrastRatio, minimumRatio, semanticContrastPairs } = await import("../src/lib/contrast.ts");

const TOKEN_FILES = new Set(["src/styles/tokens.css", "src/lib/motion.ts"]);
const SKIP_FILES = new Set(["scripts/check-tokens.mjs"]);
const SCAN_DIRS = ["src", "scripts", "tests"];
const ROOT_FILES = ["next.config.ts", "playwright.config.ts", "eslint.config.mjs"];
const SKIP_DIRS = new Set(["node_modules", ".next", "generated"]);
const EXTENSIONS = new Set([".css", ".ts", ".tsx", ".js", ".mjs", ".jsx"]);
const PALETTE_ALLOWED_PREFIX = "src/app/dev/";

const NAMED_COLOURS =
  "white|black|gray|grey|red|blue|green|yellow|orange|purple|pink|brown|silver|gold|navy|beige|ivory|tan|maroon|olive|teal|aqua|cyan|magenta|lime";

const rules = [
  { name: "hex colour", re: /(?<![\w&/])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/i, in: "all" },
  { name: "colour function", re: /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\s*\(/i, in: "all" },
  { name: "cubic-bezier easing", re: /cubic-bezier\s*\(/i, in: "all" },
  { name: "steps() easing", re: /\bsteps\s*\(/i, in: "all" },
  { name: "duration in ms", re: /\b\d+(?:\.\d+)?ms\b/, in: "all" },
  { name: "duration in s", re: /(?<![\w.-])\d*\.?\d+s\b/, in: "css" },
  { name: "numeric duration or delay", re: /\b(?:duration|delay)\s*:\s*\d/, in: "script" },
  { name: "easing string", re: /\beasing\s*:\s*["'`]/, in: "script" },
  {
    name: "easing keyword",
    in: "css",
    test: (line) => /(?:transition|animation)[\w-]*\s*:/.test(line) && /\b(?:ease(?:-in|-out|-in-out)?|linear)\b/.test(stripVar(line)),
  },
  {
    name: "named colour",
    in: "css",
    test: (line) =>
      /(?:^|[\s;{])(?:color|background(?:-color)?|border(?:-[a-z]+)*|outline(?:-color)?|fill|stroke|box-shadow|text-decoration(?:-color)?|caret-color|accent-color)\s*:/.test(line) &&
      new RegExp(`\\b(?:${NAMED_COLOURS})\\b`, "i").test(stripVar(line)),
  },
];

function stripVar(line) {
  return line.replace(/var\([^)]*\)/g, "");
}

function walk(dir, out) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, out);
    else if (EXTENSIONS.has(path.extname(entry))) out.push(full);
  }
  return out;
}

const files = [];
for (const dir of SCAN_DIRS) {
  try {
    walk(path.join(root, dir), files);
  } catch {
    // directory does not exist yet
  }
}
for (const file of ROOT_FILES) {
  try {
    statSync(path.join(root, file));
    files.push(path.join(root, file));
  } catch {
    // optional file
  }
}

const problems = [];

for (const file of files) {
  const rel = path.relative(root, file).split(path.sep).join("/");
  if (TOKEN_FILES.has(rel) || SKIP_FILES.has(rel)) continue;
  const kind = path.extname(file) === ".css" ? "css" : "script";
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, index) => {
    for (const rule of rules) {
      if (rule.in !== "all" && rule.in !== kind) continue;
      const hit = rule.test ? rule.test(line) : rule.re.test(line);
      if (hit) problems.push(`${rel}:${index + 1}  ${rule.name}  ${line.trim()}`);
    }
    if (rel.startsWith("src/") && line.includes("--palette-") && !rel.startsWith(PALETTE_ALLOWED_PREFIX)) {
      problems.push(`${rel}:${index + 1}  raw palette token (use a semantic token)  ${line.trim()}`);
    }
  });
}

// 3. Motion parity between tokens.css and motion.ts
const tokens = readTokens();
const cssMotion = new Map([...tokens].filter(([name]) => name.startsWith("--motion-")));
const normalise = (value) => String(value).replace(/\s+/g, " ").trim();
for (const [name, value] of Object.entries(motionTokens)) {
  if (!cssMotion.has(name)) problems.push(`motion.ts ${name} is missing from tokens.css`);
  else if (normalise(cssMotion.get(name)) !== normalise(value)) {
    problems.push(`motion token ${name}: tokens.css "${cssMotion.get(name)}" differs from motion.ts "${value}"`);
  }
}
for (const name of cssMotion.keys()) {
  if (!(name in motionTokens)) problems.push(`tokens.css ${name} is missing from src/lib/motion.ts`);
}

// 4. Contrast
const palette = readPalette(tokens);
console.log("Contrast pairs from the brief:");
for (const result of checkContrastPairs(palette)) {
  const { pair, ratio } = result;
  const status = result.problems.length ? "FAIL" : "ok  ";
  console.log(
    `  ${status} ${pair.foreground} on ${pair.background}: ${ratio.toFixed(2)} (brief ${pair.expected}), allowed for ${pair.allowedUses.join(", ")}`,
  );
  for (const problem of result.problems) problems.push(`contrast ${pair.foreground} on ${pair.background}: ${problem}`);
}
console.log("Semantic pairings:");
for (const pair of semanticContrastPairs) {
  const ratio = contrastRatio(resolveToken(tokens, pair.foreground), resolveToken(tokens, pair.background));
  const ok = ratio >= minimumRatio[pair.use];
  console.log(`  ${ok ? "ok  " : "FAIL"} ${pair.foreground} on ${pair.background}: ${ratio.toFixed(2)} (needs ${minimumRatio[pair.use]} for ${pair.use})`);
  if (!ok) problems.push(`contrast ${pair.foreground} on ${pair.background}: ${ratio.toFixed(2)} is below ${minimumRatio[pair.use]}`);
}

console.log(`Scanned ${files.length} files; ${Object.keys(motionTokens).length} motion tokens in parity check.`);
if (problems.length) {
  console.error(`\ncheck:tokens found ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log("check:tokens passed.");
