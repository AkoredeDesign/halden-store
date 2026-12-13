import { renameSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { nextFrames, waitForReveals } from "../e2e/helpers";
import { MAX_SHOTS, SHOT_PAGES, SHOT_SIZES } from "./shots";

// Run through `npm run shots -- phase-N [--video]` only (scripts/shots.mjs
// checks the phase and sets these).
const phase = process.env.SHOTS_PHASE ?? "";
const video = process.env.SHOTS_VIDEO === "1";
const dir = `docs/screenshots/${phase}`;

test.beforeAll(() => {
  if (!/^phase-\d+$/.test(phase)) throw new Error("Run through `npm run shots -- phase-N`.");
  if (SHOT_PAGES.length * SHOT_SIZES.length > MAX_SHOTS) throw new Error(`At most ${MAX_SHOTS} screenshots per phase.`);
});

for (const size of SHOT_SIZES) {
  for (const shot of SHOT_PAGES) {
    test(`${shot.name} at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      const response = await page.goto(shot.path, { waitUntil: "networkidle" });
      expect(response?.status()).toBeLessThan(400);
      await page.evaluate(() => document.fonts.ready);
      if (await page.locator("[data-hero]").count()) await page.waitForSelector("[data-hero-ready]", { state: "attached" });
      await waitForReveals(page);
      await nextFrames(page);
      await page.screenshot({ path: `${dir}/${shot.name}-${size.width}.png` });
    });
  }

  test(`video at ${size.width}x${size.height}`, async ({ browser }) => {
    test.skip(!video, "videos only with --video");
    const context = await browser.newContext({ viewport: size, recordVideo: { dir: "test-results/shots/video", size } });
    const page = await context.newPage();
    for (const shot of SHOT_PAGES) {
      await page.goto(shot.path, { waitUntil: "networkidle" });
      await page.waitForTimeout(1500);
      const total = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
      for (let y = 0; y <= total; y += 60) {
        await page.evaluate((top) => window.scrollTo(0, top), y);
        await page.waitForTimeout(60);
      }
      await page.waitForTimeout(800);
    }
    const recording = page.video();
    await context.close();
    if (recording) renameSync(await recording.path(), `${dir}/walkthrough-${size.width}x${size.height}.webm`);
  });
}
