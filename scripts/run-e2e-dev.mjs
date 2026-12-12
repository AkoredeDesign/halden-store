// Runs the Playwright suite against `next dev` (sets E2E_MODE=dev portably).
import { spawnSync } from "node:child_process";

const result = spawnSync("npx", ["playwright", "test", ...process.argv.slice(2)], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, E2E_MODE: "dev" },
});
process.exit(result.status ?? 1);
