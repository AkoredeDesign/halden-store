import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { horizontalOverflow, scrollThrough, widths } from "../e2e/helpers";

// One axe run (390 and 1440) and one overflow run (320, 390, 768, 1440) per
// page, against the deployed site. Pages come from scripts/verify-production.mjs.
const pages = (process.env.VERIFY_PAGES ?? "/").split(",");

for (const path of pages) {
  for (const width of [390, 1440]) {
    test(`${path}: axe finds 0 violations at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path, { waitUntil: "networkidle" });
      await scrollThrough(page);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
    });
  }
  test(`${path}: no horizontal overflow at ${widths.join(", ")}`, async ({ page }) => {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path, { waitUntil: "networkidle" });
      let worst = await horizontalOverflow(page);
      await scrollThrough(page, async () => {
        worst = Math.max(worst, await horizontalOverflow(page));
      });
      expect(worst, `${path} at ${width}`).toBeLessThanOrEqual(0);
    }
  });
}
