// npm run test:area -- <area> [playwright args]
// <area>: a spec name in tests/e2e (home, collections, shell, data, ...),
// a spec path, or a tag (@smoke). Runs only those tests, on the existing
// production build (run `npm run build` once first).
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";

const [area, ...rest] = process.argv.slice(2);
const areas = readdirSync("tests/e2e").filter((f) => f.endsWith(".spec.ts")).map((f) => f.replace(".spec.ts", ""));
let args;
if (!area) args = null;
else if (area.startsWith("@")) args = ["--grep", area];
else if (existsSync(`tests/e2e/${area}.spec.ts`)) args = [`tests/e2e/${area}.spec.ts`];
else if (existsSync(area)) args = [area];
if (!args) {
  console.error(`Usage: npm run test:area -- <area|@tag|path>\nAreas: ${areas.join(", ")}`);
  process.exit(1);
}
const result = spawnSync("npx", ["playwright", "test", ...args, ...rest], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);
