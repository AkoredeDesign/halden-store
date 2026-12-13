import { defineConfig } from "@playwright/test";

/**
 * Post-merge check against production (scripts/verify-production.mjs):
 * one axe and overflow run on the pages given in VERIFY_PAGES. No server.
 */
export default defineConfig({
  testDir: "./tests/verify",
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: [["list"]],
  outputDir: "./test-results/verify",
  use: { baseURL: process.env.VERIFY_URL, channel: "chrome", headless: true },
});
