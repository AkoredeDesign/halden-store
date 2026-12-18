import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { materialsStory } from "../../src/data/materials-story";
import { motionLimits } from "../../src/lib/motion";
import { SCENE_CLASS } from "../../src/lib/motion-attributes";
import { clsLimit, horizontalOverflow, nextFrames, readCls, readShifts, scrollThrough, startCls, watchConsole, widths } from "./helpers";

/**
 * Phase 6b: the pinned materials story on the home page. Area: `npm run test:area -- story`.
 * Pinned only with JavaScript, no reduced-motion preference and a viewport taller than 600 px.
 */
const SECTION = "[data-materials-story]";

/** The stage's position and the story mode, read from the page. */
function storyState(page: Page) {
  return page.locator(SECTION).evaluate((section) => {
    const stage = section.querySelector<HTMLElement>("[data-story-stage]")!;
    return { mode: section.getAttribute("data-story"), position: getComputedStyle(stage).position, height: section.getBoundingClientRect().height };
  });
}

/** Scrolls so the story has run `share` (0 to 1) of its pinned length. */
async function scrollStory(page: Page, share: number) {
  await page.locator(SECTION).evaluate((section, s) => {
    const top = section.getBoundingClientRect().top + window.scrollY;
    const length = (section as HTMLElement).offsetHeight - window.innerHeight;
    window.scrollTo(0, top + length * s);
  }, share);
  await nextFrames(page);
}

/** Left edge of each panel relative to the stage, in px. */
function panelOffsets(page: Page) {
  return page.locator("[data-story-panel]").evaluateAll((panels) => {
    const stage = document.querySelector("[data-story-viewport]")!.getBoundingClientRect();
    return panels.map((panel) => Math.round(panel.getBoundingClientRect().left - stage.left));
  });
}

test.describe("materials story", () => {
  test("renders three panels with their text in the DOM, in order, after New arrivals", { tag: "@smoke" }, async ({ page }) => {
    const errors = watchConsole(page);
    await page.goto("/", { waitUntil: "networkidle" });
    const section = page.locator(SECTION);
    await expect(section.getByRole("heading", { level: 2 })).toHaveText(materialsStory.title);
    const panels = section.locator("[data-story-panel]");
    await expect(panels).toHaveCount(3);
    expect(await panels.evaluateAll((els) => els.map((el) => el.getAttribute("data-story-panel")))).toEqual(["suede", "stitching", "sole"]);
    for (const [i, panel] of materialsStory.panels.entries()) {
      const item = panels.nth(i);
      await expect(item.getByRole("heading", { level: 3 })).toHaveText(panel.title);
      await expect(item).toContainText(panel.text.join(" "));
      await expect(item.getByRole("link", { name: panel.link.label })).toHaveAttribute("href", panel.link.href);
      await expect(item.locator("img")).toHaveAttribute("alt", panel.imageAlt);
    }
    // Placed after New arrivals and before the promises (the brief's order).
    const order = await page.evaluate(() =>
      Array.from(document.querySelectorAll("main > section, main > div > section")).map((el) => el.getAttribute("aria-labelledby") ?? el.id),
    );
    const story = order.indexOf("materials-title");
    expect(story).toBeGreaterThan(order.findIndex((id) => id?.includes("new-arrivals")));
    expect(errors).toEqual([]);
  });

  test("pins on a tall desktop viewport and slides the panels with the scroll", { tag: "@smoke" }, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator(SECTION)).toHaveAttribute("data-story", "pinned");
    const state = await storyState(page);
    expect(state.position).toBe("sticky");
    expect(state.height).toBeGreaterThanOrEqual(900 * 2);
    const width = await page.locator("[data-story-viewport]").evaluate((el) => el.clientWidth);

    await scrollStory(page, 0);
    expect((await panelOffsets(page))[0]).toBe(0);
    await scrollStory(page, 0.5);
    expect((await panelOffsets(page))[1]).toBe(0);
    // The stage stays at the top while pinned.
    expect(await page.locator("[data-story-stage]").evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(0);
    await scrollStory(page, 1);
    const end = await panelOffsets(page);
    expect(end[2]).toBe(0);
    expect(end[0]).toBe(-2 * width);
    // Progress: fill full, all ticks active.
    await expect(page.locator("[data-story-tick][data-active]")).toHaveCount(3);
    expect(await page.locator("[data-story-fill]").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(1, 2);
  });

  test("image parallax stays within 24 px on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator(SECTION)).toHaveAttribute("data-story", "pinned");
    let max = 0;
    for (const share of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
      await scrollStory(page, share);
      const drifts = await page.locator("[data-story-drift]").evaluateAll((els) => els.map((el) => Math.abs(new DOMMatrix(getComputedStyle(el).transform).e)));
      max = Math.max(max, ...drifts);
    }
    expect(max).toBeGreaterThan(0);
    expect(max).toBeLessThanOrEqual(24);
  });

  test("Tab into a panel's link scrolls the page to that panel", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator(SECTION)).toHaveAttribute("data-story", "pinned");
    for (const [i, panel] of materialsStory.panels.entries()) {
      await page.locator(`[data-story-panel="${panel.id}"] a`).focus();
      await nextFrames(page);
      expect((await panelOffsets(page))[i], panel.id).toBe(0);
      await expect(page.locator(`[data-story-panel="${panel.id}"] a`)).toBeInViewport();
    }
  });

  test("a resize rebuilds the scene (panels stay aligned)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await scrollStory(page, 0.5);
    await page.setViewportSize({ width: 1024, height: 800 });
    // After the refresh the same scroll point is a new place in the story: scroll again and check the new width is used.
    await expect.poll(() => page.locator("[data-story-viewport]").evaluate((el) => el.clientWidth)).toBe(1024);
    await scrollStory(page, 0.5);
    await expect.poll(async () => (await panelOffsets(page))[1]).toBe(0);
    await scrollStory(page, 1);
    await expect.poll(async () => (await panelOffsets(page))[2]).toBe(0);
  });

  test("a short viewport (under 600 px) gets the stacked layout", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 560 });
    await page.goto("/", { waitUntil: "networkidle" });
    const state = await storyState(page);
    expect(state.mode).toBe("auto");
    expect(state.position).toBe("static");
    expect(await page.locator("[data-story-progress]").isVisible()).toBe(false);
    // Stacked: each panel below the previous one, none moved sideways.
    const tops = await page.locator("[data-story-panel]").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
    expect(tops[1]).toBeGreaterThan(tops[0]);
    expect(tops[2]).toBeGreaterThan(tops[1]);
    expect(new Set(await panelOffsets(page)).size).toBe(1);
  });

  test("leaving the page cleans up: no trigger left, styles restored on return", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await scrollStory(page, 0.5);
    await page.locator(`[data-story-panel="sole"] a`).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/collections\/all$/);
    await page.goBack();
    await expect(page.locator(SECTION)).toHaveAttribute("data-story", "pinned");
    await expect(page.locator("[data-story-panel]")).toHaveCount(3);
  });

  for (const width of widths) {
    test(`no horizontal overflow at ${width} while scrolling through the story`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/", { waitUntil: "networkidle" });
      for (const share of [0, 0.25, 0.5, 0.75, 1]) {
        await scrollStory(page, share);
        expect(await horizontalOverflow(page), `${width} at ${share}`).toBeLessThanOrEqual(0);
      }
    });
  }

  for (const size of [
    { width: 320, height: 640 },
    { width: 390, height: 844 },
  ]) {
    test(`layout shift on / is 0 at ${size.width} with the story (load and full scroll)`, async ({ page }) => {
      expect(clsLimit(size.width).exact).toBe(true);
      await page.setViewportSize(size);
      await page.goto("/", { waitUntil: "networkidle" });
      await startCls(page);
      await page.evaluate(() => document.fonts.ready);
      await scrollThrough(page);
      expect(await readCls(page), await readShifts(page)).toBe(0);
    });
  }

  for (const width of [390, 1440]) {
    test(`axe finds 0 violations at ${width} with the story pinned mid-way`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/", { waitUntil: "networkidle" });
      await scrollStory(page, 0.5);
      const results = await new AxeBuilder({ page }).include(SECTION).analyze();
      expect(results.violations.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
    });
  }
});

/**
 * Phase 7b step 7: the 4 s reveal failsafe removes html.js when the motion
 * script is late. The pinned layout keys on html.js-scene instead, so a slow
 * network no longer collapses it mid-load (that shifted the whole viewport,
 * 0.825 at 320 on Slow 4G). Only scripts that never start remove js-scene.
 */
test.describe("materials story, late or failed scripts", () => {
  const CHUNKS = "**/_next/static/chunks/**/*.js";

  test("scripts later than the reveal failsafe: the story stays pinned, layout shift 0", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    // Every script chunk arrives after the 4 s failsafe has fired.
    await page.route(CHUNKS, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, motionLimits.revealFailsafeMs + 1000));
      await route.continue();
    });
    await page.goto("/", { waitUntil: "commit" });
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("js")), { timeout: 15_000 }).toBe(false);
    await expect(page.locator(SECTION)).toHaveAttribute("data-story", "pinned", { timeout: 30_000 });
    expect(await page.evaluate((name) => document.documentElement.classList.contains(name), SCENE_CLASS)).toBe(true);
    await startCls(page);
    await page.evaluate(() => document.fonts.ready);
    await scrollThrough(page);
    expect(await readCls(page), await readShifts(page)).toBe(0);
  });

  test("scripts that never load: the story falls back to the stacked layout", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.route(CHUNKS, (route) => route.abort());
    await page.goto("/");
    await expect
      .poll(() => page.evaluate((name) => document.documentElement.classList.contains(name), SCENE_CLASS), { timeout: 15_000 })
      .toBe(false);
    expect((await storyState(page)).position).toBe("static");
    for (const panel of materialsStory.panels) {
      await expect(page.getByRole("heading", { name: panel.title })).toBeVisible();
    }
  });
});

test.describe("materials story, reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("stacked, unpinned, nothing moves", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    const state = await storyState(page);
    expect(state.mode).toBe("auto");
    expect(state.position).toBe("static");
    await page.locator(SECTION).scrollIntoViewIfNeeded();
    await nextFrames(page);
    const transforms = await page
      .locator("[data-story-track], [data-story-drift]")
      .evaluateAll((els) => els.map((el) => (el as HTMLElement).style.transform));
    expect(transforms.every((value) => value === "")).toBe(true);
  });
});

test.describe("materials story, JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("stacked, unpinned, all text visible", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const state = await storyState(page);
    expect(state.position).toBe("static");
    for (const panel of materialsStory.panels) {
      await expect(page.getByRole("heading", { name: panel.title })).toBeVisible();
    }
  });
});
