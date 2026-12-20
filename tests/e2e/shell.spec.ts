import { readdirSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { collectionPageHandles, productHandles } from "../../src/data/handles";
import { SITE_URL } from "../../src/lib/site-url";
import { horizontalOverflow, mode, watchConsole, widths } from "./helpers";

// The 404 page. The content pages (about, size guide, utility pages) and the
// branded 404 details are in pages.spec.ts; home, collections and products
// have their own specs.
const pages = [{ path: "/404", name: "404", status: 404, heading: "Page not found" }];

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

for (const target of pages.slice(0, 1)) {
  for (const width of widths) {
    test(`${target.name}: no horizontal overflow at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(target.path, { waitUntil: "networkidle" });
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }
}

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

test("wordmark: Cormorant Garamond on the header logo and footer HALDEN only; logo name and link unchanged; footer HALDEN inside its column at 320, 390 and 768", async ({ page }) => {
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/about", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const logo = page.locator("header").getByRole("link", { name: "Halden", exact: true });
    await expect(logo).toHaveAttribute("href", "/");
    const m = await page.evaluate(() => {
      const family = (el: Element) => getComputedStyle(el).fontFamily;
      const logo = document.querySelector("header a[href='/']")!;
      const word = document.querySelector("footer p[aria-hidden='true']")!;
      const letters = [...word.children].map((el) => el.getBoundingClientRect());
      const column = document.querySelector("footer .container")!;
      const style = getComputedStyle(column);
      const box = column.getBoundingClientRect();
      return {
        logo: family(logo),
        footer: family(word),
        heading: family(document.querySelector("h1")!),
        left: Math.min(...letters.map((r) => r.left)),
        right: Math.max(...letters.map((r) => r.right)),
        colLeft: box.left + parseFloat(style.paddingLeft),
        colRight: box.right - parseFloat(style.paddingRight),
      };
    });
    expect(m.logo, `${width}`).toContain("Cormorant Garamond");
    expect(m.footer, `${width}`).toContain("Cormorant Garamond");
    expect(m.heading, `${width}`).toContain("Plus Jakarta Sans");
    expect(m.left, `${width}`).toBeGreaterThanOrEqual(m.colLeft - 0.5);
    expect(m.right, `${width}`).toBeLessThanOrEqual(m.colRight + 0.5);
  }
});

test.describe("production only", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(mode(testInfo) !== "start", "checks the production server");
  });

  test("robots meta and X-Robots-Tag header on /", { tag: "@smoke" }, async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots).toContain("noindex");
    expect(robots).toContain("nofollow");
  });

  test("share tags: every page has its own title, description and the 1200 x 630 image; icons and manifest load", { tag: "@smoke" }, async ({ request }) => {
    const decode = (text: string) => text.replaceAll("&#x27;", "'").replaceAll("&amp;", "&");
    const titles = new Set<string>();
    const paths = ["/", "/collections/all", "/collections/court", "/products/ashby", "/products/tobin", "/about", "/size-guide", "/cart"];
    for (const path of paths) {
      const html = decode(await (await request.get(path)).text());
      const meta = (name: string) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1];
      const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
      expect(title, path).toContain("Halden");
      titles.add(title!);
      expect(meta("og:title"), path).toBe(title);
      expect(meta("twitter:title"), path).toBe(title);
      expect(meta("description"), path).toBeTruthy();
      expect(meta("og:description"), path).toBe(meta("description"));
      expect(meta("twitter:card"), path).toBe("summary_large_image");
      expect(meta("og:image:width"), path).toBe("1200");
      expect(meta("og:image:height"), path).toBe("630");
      expect(meta("og:image:alt"), path).toContain("Ashby");
      expect(meta("twitter:image"), path).toContain("/opengraph-image");
      expect(meta("robots"), path).toContain("noindex");
    }
    expect(titles.size).toBe(paths.length);
    for (const path of ["/favicon.ico", "/icon.svg", "/apple-icon.png", "/opengraph-image.jpg", "/manifest.webmanifest"]) {
      expect((await request.get(path)).status(), path).toBe(200);
    }
  });

  // Every page.tsx under src/app, so a new route is covered by itself.
  test("every route has its share tags, an absolute share image and its own canonical", { tag: "@smoke" }, async ({ request }) => {
    const handles: Record<string, readonly string[]> = { collections: collectionPageHandles, products: productHandles };
    const routes = readdirSync("src/app", { recursive: true, encoding: "utf8" })
      .map((file) => file.replaceAll("\\", "/"))
      .filter((file) => /(^|\/)page\.tsx$/.test(file))
      .map((file) => `/${file.replace(/\/?page\.tsx$/, "")}`)
      .flatMap((route) => (route.endsWith("/[handle]") ? handles[route.split("/")[1]].map((handle) => route.replace("[handle]", handle)) : [route]));
    expect(routes).toEqual(expect.arrayContaining(["/", "/search", "/checkout/confirmation", "/collections/all", "/products/tobin"]));
    const alt = readFileSync("src/app/opengraph-image.alt.txt", "utf8").trim();
    const images = new Set<string>();

    for (const path of [...routes, "/no-such-page"]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(path === "/no-such-page" ? 404 : 200);
      const html = (await response.text()).replaceAll("&#x27;", "'").replaceAll("&amp;", "&");
      const meta = (name: string) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1];
      for (const name of ["og:title", "og:description", "twitter:card"]) expect(meta(name), `${path} ${name}`).toBeTruthy();
      for (const name of ["og:image", "twitter:image"]) {
        const url = meta(name) ?? "";
        expect(url.startsWith(`${SITE_URL}/opengraph-image`), `${path} ${name}: ${url}`).toBe(true);
        images.add(url.slice(SITE_URL.length));
      }
      expect(meta("og:image:alt"), path).toBe(alt);
      expect(meta("twitter:image:alt"), path).toBe(alt);
      const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
      if (path === "/no-such-page") {
        expect(canonical, path).toBeUndefined();
      } else {
        expect(new URL(canonical ?? "").href, path).toBe(new URL(path, SITE_URL).href);
        expect(new URL(meta("og:url") ?? "").href, path).toBe(new URL(path, SITE_URL).href);
      }
    }
    for (const image of images) {
      const response = await request.get(image);
      expect(response.status(), image).toBe(200);
      expect(response.headers()["content-type"], image).toContain("image/");
    }
  });

  test("robots.txt has no Disallow", { tag: "@smoke" }, async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain("Allow: /");
    expect(body.toLowerCase()).not.toContain("disallow");
    expect(body.toLowerCase()).not.toContain("sitemap");
  });

  for (const path of ["/dev/tokens", "/dev/fonts"]) {
    test(`${path} is a 404`, { tag: "@smoke" }, async ({ request }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(404);
    });
  }
});
