// Reads custom properties from src/styles/tokens.css.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const tokensPath = path.join(root, "src", "styles", "tokens.css");

/** Map of custom property name to raw value, e.g. "--color-page" -> "var(...)". */
export function readTokens() {
  const css = readFileSync(tokensPath, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const tokens = new Map();
  for (const match of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    tokens.set(match[1], match[2].trim());
  }
  return tokens;
}

/** Follows var(--x) chains to a final value. */
export function resolveToken(tokens, name, seen = new Set()) {
  if (seen.has(name)) throw new Error(`Circular token: ${name}`);
  seen.add(name);
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`Unknown token: ${name}`);
  const ref = value.match(/^var\((--[a-z0-9-]+)\)$/i);
  return ref ? resolveToken(tokens, ref[1], seen) : value;
}

/** The raw palette as { oatmeal: "<hex>", ... }. */
export function readPalette(tokens = readTokens()) {
  const palette = {};
  for (const [name, value] of tokens) {
    if (name.startsWith("--palette-")) palette[name.slice("--palette-".length)] = value;
  }
  return palette;
}
