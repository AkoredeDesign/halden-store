import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const srcDir = path.join(root, "src");
const suffixes = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

function findFile(basePath) {
  for (const suffix of suffixes) {
    const candidate = basePath + suffix;
    if (existsSync(candidate) && (suffix !== "" || path.extname(candidate))) return candidate;
  }
  return undefined;
}

export async function resolve(specifier, context, nextResolve) {
  let basePath;
  if (specifier.startsWith("@/")) {
    basePath = path.join(srcDir, specifier.slice(2));
  } else if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    basePath = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
  }
  if (basePath) {
    const file = findFile(basePath);
    if (file) return nextResolve(pathToFileURL(file).href, context);
  }
  return nextResolve(specifier, context);
}
