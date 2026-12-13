import { existsSync } from "node:fs";
import { availableParallelism } from "node:os";
import { defineConfig } from "@playwright/test";

/**
 * End-to-end checks (axe, overflow, layout shift, console, headers).
 * Fast workflow (CLAUDE.md): one production build, one server, tests in
 * parallel on about half the CPU cores.
 *
 *   npm run test:smoke            @smoke tests only (target under 3 minutes)
 *   npm run test:area -- <area>   one spec (home, collections, shell, data) or a @tag
 *   npm run test:full             everything, once before a merge
 *   npm run test:e2e:dev          against `next dev` (dev-only pages)
 *
 * Production mode serves the existing build with `next start`; it never
 * builds. Run `npm run build` once first. Screenshots and videos are not
 * part of any test run: `npm run shots` (playwright.shots.config.ts).
 * Runs against the installed Google Chrome (channel "chrome").
 */
const mode = process.env.E2E_MODE === "dev" ? "dev" : "start";
const port = mode === "dev" ? 3211 : 3210;

if (mode === "start" && !existsSync(".next/BUILD_ID")) {
  throw new Error("No production build found. Run `npm run build` once, then the tests.");
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: Math.max(1, Math.round(availableParallelism() / 2)),
  reporter: [["list"]],
  outputDir: "./test-results",
  use: {
    baseURL: `http://localhost:${port}`,
    channel: "chrome",
    headless: true,
  },
  metadata: { mode },
  webServer: {
    command: mode === "dev" ? `npx next dev -p ${port}` : `npx next start -p ${port}`,
    url: `http://localhost:${port}/`,
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
