import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

/**
 * Screenshots and videos, opt-in only: `npm run shots -- phase-N [--video]`
 * (scripts/shots.mjs). Never part of a test run. Serves the existing
 * production build.
 */
if (!existsSync(".next/BUILD_ID")) throw new Error("No production build found. Run `npm run build` first.");

export default defineConfig({
  testDir: "./tests/shots",
  workers: 1,
  reporter: [["list"]],
  outputDir: "./test-results/shots",
  use: { baseURL: "http://localhost:3212", channel: "chrome", headless: true },
  webServer: {
    command: "npx next start -p 3212",
    url: "http://localhost:3212/",
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
