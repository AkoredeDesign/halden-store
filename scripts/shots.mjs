// npm run shots -- phase-N [--video]
// Opt-in screenshots (at most 6, at 390 and 1440) into docs/screenshots/phase-N/,
// and videos only with --video. Refuses a phase already ticked as done in
// BUILD-PLAN.md, so earlier phases' folders are never overwritten.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";

const args = process.argv.slice(2);
const phase = args.find((a) => !a.startsWith("--"));
const video = args.includes("--video");
if (!phase || !/^phase-\d+[a-z]?(-\d+)?$/.test(phase)) {
  console.error("Usage: npm run shots -- phase-N[a] [--video]");
  process.exit(1);
}
const number = phase.split("-")[1];
const plan = readFileSync("BUILD-PLAN.md", "utf8");
if (new RegExp(`^- \\[x\\] \\*\\*${number}\\.`, "m").test(plan)) {
  console.error(`Phase ${number} is ticked as done in BUILD-PLAN.md; its screenshots are final and are not overwritten.`);
  process.exit(1);
}
if (!existsSync(".next/BUILD_ID")) {
  console.error("No production build found. Run `npm run build` first.");
  process.exit(1);
}
mkdirSync(`docs/screenshots/${phase}`, { recursive: true });
const result = spawnSync("npx", ["playwright", "test", "-c", "playwright.shots.config.ts"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, SHOTS_PHASE: phase, SHOTS_VIDEO: video ? "1" : "0" },
});
process.exit(result.status ?? 1);
