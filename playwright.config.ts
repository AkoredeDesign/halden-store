import { defineConfig } from "@playwright/test";

/**
 * End-to-end checks (axe, overflow, headers, console, screenshots).
 *
 * Runs against the installed Google Chrome (channel "chrome"), so no browser
 * download is needed. Playwright starts the server and stops it when done.
 *
 *   npm run test:e2e        production build (`next start`); run `npm run build` first
 *   npm run test:e2e:dev    development server (`next dev`), for dev-only pages
 */
const mode = process.env.E2E_MODE === "dev" ? "dev" : "start";
const port = mode === "dev" ? 3211 : 3210;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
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
