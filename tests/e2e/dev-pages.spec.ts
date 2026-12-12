import { expect, test } from "@playwright/test";
import { mode } from "./helpers";

// Development-only pages: rendered under `next dev`, screenshots for review.
test.describe("dev pages (next dev)", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(mode(testInfo) !== "dev", "dev pages exist only under next dev");
  });

  for (const width of [390, 1440]) {
    test(`/dev/fonts screenshot at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto("/dev/fonts");
      expect(response?.status()).toBe(200);
      await page.evaluate(() => document.fonts.ready);
      // Hide the Next.js dev indicator so it does not cover the samples.
      await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
      await expect(page.getByRole("heading", { name: "Font pairings" })).toBeVisible();
      await page.screenshot({ path: `docs/screenshots/phase-0/fonts-${width}.png`, fullPage: true });
    });
  }

  test("/dev/tokens renders", async ({ page }) => {
    const response = await page.goto("/dev/tokens");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Design tokens" })).toBeVisible();
  });
});
