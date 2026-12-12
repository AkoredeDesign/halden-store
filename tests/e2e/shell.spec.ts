import AxeBuilder from "@axe-core/playwright";
import { expect, test, type ConsoleMessage, type Page } from "@playwright/test";
import { mode, widths } from "./helpers";

const pages = [
  { path: "/", name: "home", status: 200 },
  { path: "/404", name: "404", status: 404 },
];

/** Collects console errors and uncaught page errors. */
function watchConsole(page: Page, expectedStatus: number) {
  const errors: string[] = [];
  page.on("console", (message: ConsoleMessage) => {
    if (message.type() !== "error") return;
    // The 404 page's own document response is logged by Chrome as a failed resource.
    if (expectedStatus === 404 && message.text().includes("status of 404")) return;
    errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

for (const target of pages) {
  test.describe(`${target.name} (${target.path})`, () => {
    test("loads with the expected status and no console errors", async ({ page }) => {
      const errors = watchConsole(page, target.status);
      const response = await page.goto(target.path, { waitUntil: "networkidle" });
      expect(response?.status()).toBe(target.status);
      await expect(page.locator("h1")).toBeVisible();
      expect(errors).toEqual([]);
    });

    for (const width of [390, 1440]) {
      test(`axe finds 0 violations at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(target.path, { waitUntil: "networkidle" });
        const results = await new AxeBuilder({ page }).analyze();
        const summary = results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
        expect(summary).toEqual([]);
      });
    }

    for (const width of widths) {
      test(`no horizontal overflow at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(target.path, { waitUntil: "networkidle" });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }

    test("layout shift is 0", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(target.path, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const cls = await page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            let total = 0;
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
                if (!entry.hadRecentInput) total += entry.value;
              }
            }).observe({ type: "layout-shift", buffered: true });
            requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => resolve(total), 1000)));
          }),
      );
      expect(cls).toBe(0);
    });
  });
}

test("skip link is the first tab stop and becomes visible", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  const box = await skip.boundingBox();
  expect(box && box.y >= 0).toBeTruthy();
});

test("holding page shows only the wordmark and the one line", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Halden");
  await expect(page.locator("main p")).toHaveText(["Concept store by Ecom Elevate. Opening soon."]);
});

test.describe("production only", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(mode(testInfo) !== "start", "checks the production server");
  });

  test("robots meta and X-Robots-Tag header on /", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots).toContain("noindex");
    expect(robots).toContain("nofollow");
  });

  test("robots.txt has no Disallow", async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain("Allow: /");
    expect(body.toLowerCase()).not.toContain("disallow");
    expect(body.toLowerCase()).not.toContain("sitemap");
  });

  for (const target of pages) {
    for (const width of [390, 1440]) {
      test(`screenshot ${target.name} at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(target.path, { waitUntil: "networkidle" });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: `docs/screenshots/phase-0/${target.name}-${width}.png` });
      });
    }
  }

  for (const path of ["/dev/tokens", "/dev/fonts"]) {
    test(`${path} is a 404`, async ({ request }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(404);
    });
  }
});
