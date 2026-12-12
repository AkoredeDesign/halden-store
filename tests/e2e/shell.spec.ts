import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { horizontalOverflow, mode, watchConsole, widths } from "./helpers";

// Pages other than home and the collection pages (own specs: home.spec.ts, collections.spec.ts).
const pages = [
  { path: "/404", name: "404", status: 404, heading: "Page not found" },
  { path: "/products/ashby", name: "product-ashby", status: 200, heading: "This page is being built" },
  { path: "/cart", name: "cart", status: 200, heading: "This page is being built" },
  { path: "/about", name: "about", status: 200, heading: "This page is being built" },
  { path: "/size-guide", name: "size-guide", status: 200, heading: "This page is being built" },
];

for (const target of pages) {
  test.describe(`${target.name} (${target.path})`, () => {
    test("loads with the expected status and no console errors", async ({ page }) => {
      const errors = watchConsole(page, target.status);
      const response = await page.goto(target.path, { waitUntil: "networkidle" });
      expect(response?.status()).toBe(target.status);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(target.heading);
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
  });
}

for (const target of pages.slice(0, 2)) {
  for (const width of widths) {
    test(`${target.name}: no horizontal overflow at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(target.path, { waitUntil: "networkidle" });
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }
}

test("temporary pages link back home and are noindex", async ({ page }) => {
  for (const target of pages.filter((item) => item.status === 200)) {
    await page.goto(target.path);
    await expect(page.getByRole("link", { name: "Back to the home page" })).toHaveAttribute("href", "/");
    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots).toContain("noindex");
  }
});

// Unknown handles are caught by src/proxy.ts before streaming starts, so the
// status is a real 404 (Phase 2; with Cache Components a notFound() in the page
// alone would answer 200).
test("unknown collection and product handles return 404 with the not-found page", async ({ page }) => {
  for (const path of ["/collections/boots", "/collections/Court", "/collections/court/extra", "/products/halden"]) {
    const errors = watchConsole(page, 404);
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    expect(errors).toEqual([]);
  }
});

test("skip link is the first tab stop and becomes visible", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  const box = await skip.boundingBox();
  expect(box && box.y >= 0).toBeTruthy();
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

  for (const path of ["/dev/tokens", "/dev/fonts"]) {
    test(`${path} is a 404`, async ({ request }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(404);
    });
  }

  test("screenshot of a temporary page at 390", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/products/ashby", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "docs/screenshots/phase-1/temporary-route-390.png" });
  });
});
