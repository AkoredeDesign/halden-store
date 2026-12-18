import { renameSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { nextFrames, waitForAnimations, waitForReveals } from "../e2e/helpers";
import { DEV_SHOT_SETS, MAX_SHOTS, SHOT_SIZES, SHOTS as PHASE_SHOTS } from "./shots";

// Run through `npm run shots -- phase-N [--video]` only (scripts/shots.mjs
// checks the phase and sets these).
const phase = process.env.SHOTS_PHASE ?? "";
const video = process.env.SHOTS_VIDEO === "1";
const dir = `docs/screenshots/${phase}`;
const devSet = DEV_SHOT_SETS[phase];
const SHOTS = devSet ?? PHASE_SHOTS;

test.beforeAll(() => {
  if (!devSet && !/^phase-\d+[a-z]?(-\d+)?$/.test(phase)) throw new Error("Run through `npm run shots -- phase-N`.");
  if (SHOTS.length > MAX_SHOTS) throw new Error(`At most ${MAX_SHOTS} screenshots per phase.`);
});

for (const shot of SHOTS) {
  const size = SHOT_SIZES[shot.size];
  test(`${shot.name} at ${size.width}`, async ({ page }) => {
    await page.setViewportSize(size);
    if (shot.storage) {
      await page.addInitScript((storage) => {
        if (sessionStorage.getItem("__shot")) return;
        sessionStorage.setItem("__shot", "1");
        for (const [key, value] of Object.entries(storage.local ?? {})) localStorage.setItem(key, JSON.stringify(value));
        for (const [key, value] of Object.entries(storage.session ?? {})) sessionStorage.setItem(key, JSON.stringify(value));
      }, shot.storage);
    }
    // next dev keeps a socket open, so a dev set waits for load (and its own act).
    const response = await page.goto(shot.path, { waitUntil: devSet ? "load" : "networkidle" });
    if (shot.status) expect(response?.status()).toBe(shot.status);
    else expect(response?.status()).toBeLessThan(400);
    await page.evaluate(() => document.fonts.ready);
    if (await page.locator("[data-hero]").count()) await page.waitForSelector("[data-hero-ready]", { state: "attached" });
    await waitForReveals(page);
    if (shot.act) await shot.act(page);
    await waitForAnimations(page);
    await nextFrames(page);
    if (shot.clip) {
      // One element in full, from a full-page capture (no scrolling back up, so a hidden header stays hidden).
      const box = await page.locator(shot.clip).first().evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height };
      });
      // The fixed header would be painted over the clipped element in a full-page capture.
      // (keepHeader: the header itself is the shot.)
      const style = shot.keepHeader ? ".skip-link { visibility: hidden !important; }" : "header, .skip-link { visibility: hidden !important; }";
      await page.screenshot({ path: `${dir}/${shot.name}-${size.width}.png`, fullPage: true, clip: box, style });
    } else {
      await page.screenshot({ path: `${dir}/${shot.name}-${size.width}.png` });
    }
  });
}

for (const size of [SHOT_SIZES.phone, SHOT_SIZES.desktop]) {
  test(`video at ${size.width}x${size.height}`, async ({ browser }) => {
    test.skip(!video, "videos only with --video");
    const context = await browser.newContext({ viewport: size, recordVideo: { dir: "test-results/shots/video", size } });
    const page = await context.newPage();
    for (const shot of SHOTS) {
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
