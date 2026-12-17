import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

/**
 * Screenshots and videos, opt-in only: `npm run shots -- phase-N [--video]`
 * (scripts/shots.mjs). Never part of a test run. Serves the existing
 * production build; a dev set (SHOTS_DEV=1, e.g. fonts-wordmark) is served
 * by `next dev` instead, since /dev/* exists only there.
 */
const dev = process.env.SHOTS_DEV === "1";
const port = dev ? 3213 : 3212;
if (!dev && !existsSync(".next/BUILD_ID")) throw new Error("No production build found. Run `npm run build` first.");

export default defineConfig({
  testDir: "./tests/shots",
  workers: 1,
  reporter: [["list"]],
  outputDir: "./test-results/shots",
  // A dev server compiles each page on first request.
  timeout: dev ? 240_000 : 30_000,
  use: { baseURL: `http://localhost:${port}`, channel: "chrome", headless: true },
  webServer: {
    command: dev ? `npx next dev -p ${port}` : `npx next start -p ${port}`,
    url: `http://localhost:${port}/`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
