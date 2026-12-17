import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { craftSteps, materialFacts } from "../../src/data/about";
import { collections } from "../../src/data/collections";
import { faqItems } from "../../src/data/faq";
import { products } from "../../src/data/products";
import { sizeChart } from "../../src/data/sizes";
import { CONCEPT_NOTICE, RETURN_WINDOW_DAYS } from "../../src/data/store";
import {
  clsLimit,
  horizontalOverflow,
  nextFrames,
  readCls,
  readShifts,
  scrollThrough,
  startCls,
  waitForAnimations,
  watchConsole,
  widths,
} from "./helpers";

/**
 * Phase 6a content pages: about, size guide, shipping and returns, contact,
 * FAQ, care, privacy, terms, and the branded 404. Area: `npm run test:area -- pages`.
 */
const contentPages = [
  { path: "/about", title: "About | Halden", heading: "Quiet shoes in soft suede", smoke: true },
  { path: "/size-guide", title: "Size guide | Halden", heading: "Size guide", smoke: true },
  { path: "/shipping-returns", title: "Shipping and returns | Halden", heading: "Shipping and returns", smoke: true },
  { path: "/contact", title: "Contact | Halden", heading: "Contact", smoke: false },
  { path: "/faq", title: "FAQ | Halden", heading: "Questions and answers", smoke: false },
  { path: "/care", title: "Care | Halden", heading: "Suede care", smoke: true },
  { path: "/privacy", title: "Privacy | Halden", heading: "Privacy", smoke: false },
  { path: "/terms", title: "Terms | Halden", heading: "Terms", smoke: false },
] as const;

const smoke = (on: boolean) => (on ? { tag: "@smoke" } : {});

/** Heading levels in document order, outside the footer and the hidden drawers. */
function headingLevels(page: Page) {
  return page
    .locator("main :is(h1, h2, h3, h4)")
    .evaluateAll((els) => els.filter((el) => (el as HTMLElement).offsetParent !== null).map((el) => Number(el.tagName[1])));
}

for (const target of contentPages) {
  test.describe(`${target.path}`, () => {
    test("returns 200 with its title, heading, the concept notice and noindex", smoke(target.smoke), async ({ page }) => {
      const errors = watchConsole(page);
      const response = await page.goto(target.path, { waitUntil: "networkidle" });
      expect(response?.status()).toBe(200);
      expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
      await expect(page).toHaveTitle(target.title);
      expect(await page.locator('meta[name="description"]').getAttribute("content")).toBeTruthy();
      expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
      await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(target.heading);
      await expect(page.locator("footer [data-footer-notice]")).toHaveText(CONCEPT_NOTICE);
      await expect(page.locator("footer [data-footer-notice]")).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
      // Headings in order: one h1, then no level skipped.
      const levels = await headingLevels(page);
      expect(levels[0]).toBe(1);
      expect(levels.filter((level) => level === 1)).toHaveLength(1);
      for (let i = 1; i < levels.length; i += 1) expect(levels[i] - levels[i - 1], `heading ${i}`).toBeLessThanOrEqual(1);
      // No structured data on any page.
      await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    for (const width of [390, 1440]) {
      test(`axe finds 0 violations at ${width}`, smoke(target.smoke), async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(target.path, { waitUntil: "networkidle" });
        await scrollThrough(page);
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
      });
    }

    test("no horizontal overflow at 320, 390, 768 and 1440", async ({ page }) => {
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(target.path, { waitUntil: "networkidle" });
        await scrollThrough(page, async () => expect(await horizontalOverflow(page), `${width}`).toBeLessThanOrEqual(0));
      }
    });
  });
}

for (const path of ["/about", "/size-guide", "/faq"]) {
  for (const size of [
    { width: 320, height: 640 },
    { width: 390, height: 844 },
  ]) {
    test(`layout shift on ${path} is 0 at ${size.width} (load and full scroll)`, async ({ page }) => {
      expect(clsLimit(size.width).exact).toBe(true);
      await page.setViewportSize(size);
      await page.goto(path, { waitUntil: "networkidle" });
      await startCls(page);
      await page.evaluate(() => document.fonts.ready);
      await scrollThrough(page);
      expect(await readCls(page), await readShifts(page)).toBe(0);
    });
  }
}

test.describe("navigation links", () => {
  test("every header, phone menu and footer link goes to a real page", async ({ page, request }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const desktop = await page.locator("header a[href^='/'], footer a[href^='/']").evaluateAll((els) => els.map((el) => el.getAttribute("href")!));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    const menu = await page.getByRole("dialog", { name: "Menu" }).locator("a[href^='/']").evaluateAll((els) => els.map((el) => el.getAttribute("href")!));
    const hrefs = [...new Set([...desktop, ...menu])];
    for (const required of ["/about", "/size-guide", "/size-guide#fit-notes", "/shipping-returns", "/care", "/faq", "/contact", "/privacy", "/terms"]) {
      expect(hrefs).toContain(required);
    }
    for (const href of hrefs) {
      const [path, hash] = href.split("#");
      const response = await request.get(path);
      expect(response.status(), href).toBe(200);
      const body = await response.text();
      expect(body, href).not.toContain("This page is being built");
      if (hash) expect(body, href).toContain(`id="${hash}"`);
    }
  });

  test("the product page size guide drawer links to the full size guide", async ({ page }) => {
    await page.goto("/products/ashby");
    await page.getByRole("button", { name: "Size guide" }).click();
    const link = page.getByRole("dialog", { name: "Size guide" }).locator("[data-full-size-guide]");
    await expect(link).toHaveAttribute("href", "/size-guide");
  });
});

test.describe("about page", () => {
  test("shows every making step, material and collection, and the concept note", async ({ page }) => {
    await page.goto("/about");
    const steps = page.locator("[data-timeline] li");
    await expect(steps).toHaveCount(craftSteps.length);
    for (const step of craftSteps) await expect(page.getByRole("heading", { name: step.title })).toBeAttached();
    await expect(page.locator("[data-material-card]")).toHaveCount(materialFacts.length);
    for (const collection of collections) {
      await expect(page.getByRole("link", { name: `Shop ${collection.title}` })).toHaveAttribute("href", `/collections/${collection.handle}`);
    }
    await expect(page.getByRole("heading", { name: "A concept project" })).toBeAttached();
    await expect(page.locator("main").getByText(CONCEPT_NOTICE, { exact: true })).toBeAttached();
    await expect(page.locator("[data-image-slot]")).toHaveCount(3);
  });

  test("the timeline line draws with the scroll, never shrinks, and every step reveals", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/about", { waitUntil: "networkidle" });
    const timeline = page.locator("[data-timeline]");
    await expect(timeline).toHaveAttribute("data-draw", "live");
    const draw = () => timeline.evaluate((el) => Number.parseFloat(getComputedStyle(el).getPropertyValue("--draw") || "0"));
    expect(await draw()).toBe(0);
    await timeline.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await expect.poll(draw).toBeGreaterThan(0);
    const middle = await draw();
    await page.evaluate(() => window.scrollTo(0, 0));
    await nextFrames(page);
    expect(await draw()).toBe(middle);
    await scrollThrough(page);
    expect(await draw()).toBe(1);
    const pending = await page.locator("[data-timeline] li").evaluateAll((els) => els.filter((el) => el.getAttribute("data-reveal") !== "visible").length);
    expect(pending).toBe(0);
  });
});

test.describe("size guide", () => {
  test("the size chart matches the size data", async ({ page }) => {
    await page.goto("/size-guide");
    const rows = await page.locator("[data-size-chart] tbody tr").evaluateAll((trs) =>
      trs.map((tr) => Array.from(tr.querySelectorAll("th, td")).map((cell) => cell.textContent!.trim())),
    );
    expect(rows).toEqual(
      sizeChart.map((row) => [row.eu, row.footCm.toFixed(1), (Math.round((row.footCm / 2.54) * 10) / 10).toFixed(1), row.uk, row.us]),
    );
    await expect(page.locator("[data-size-chart] caption")).toContainText("approximate");
  });

  test("fit by shoe lists every product's fit note, linked to its page", async ({ page }) => {
    await page.goto("/size-guide#fit-notes");
    await expect(page.locator("[data-fit-row]")).toHaveCount(products.length);
    for (const product of products) {
      const row = page.locator(`[data-fit-row="${product.handle}"]`);
      await expect(row.getByRole("link", { name: product.title })).toHaveAttribute("href", `/products/${product.handle}`);
      await expect(row.locator("[data-fit-note]")).toHaveText(product.fitNote);
    }
    await expect(page.locator("[data-exchange-note]")).toContainText(`${RETURN_WINDOW_DAYS} days`);
  });

  const cases = [
    { name: "empty", unit: "cm", value: "", text: "Enter your foot length in centimetres.", size: null },
    { name: "not a number", unit: "cm", value: "abc", text: "Enter a number, like 26.5.", size: null },
    { name: "below range (cm)", unit: "cm", value: "22", text: "shorter than our smallest size", size: null },
    { name: "above range (cm)", unit: "cm", value: "31", text: "longer than our largest size", size: null },
    { name: "exact size length (cm)", unit: "cm", value: "26.5", text: "we suggest EU 42", size: "EU 42" },
    { name: "between sizes sizes up (cm, comma decimal)", unit: "cm", value: "26,6", text: "we suggest EU 43", size: "EU 43" },
    { name: "lowest end (cm)", unit: "cm", value: "24.5", text: "we suggest EU 40", size: "EU 40" },
    { name: "inches", unit: "in", value: "10.4", text: "we suggest EU 42", size: "EU 42" },
    { name: "above range (inches)", unit: "in", value: "12", text: "longer than our largest size", size: null },
    { name: "below range (inches)", unit: "in", value: "9", text: "shorter than our smallest size", size: null },
  ] as const;

  for (const item of cases) {
    test(`calculator: ${item.name}`, async ({ page }) => {
      await page.goto("/size-guide");
      const calculator = page.locator("[data-size-calculator]");
      if (item.unit === "in") await calculator.locator("fieldset label").filter({ hasText: "Inches" }).click();
      const input = calculator.locator("[data-foot-length]");
      await input.fill(item.value);
      await input.press("Enter");
      const result = calculator.locator("[data-size-result]");
      await expect(result).toContainText(item.text);
      await expect(page.locator("[data-size-announcer]")).toContainText(item.text);
      if (item.size) {
        await expect(result.getByText(item.size, { exact: true })).toBeVisible();
        await expect(input).not.toHaveAttribute("aria-invalid");
      } else {
        await expect(input).toHaveAttribute("aria-invalid", "true");
        await expect(input).toBeFocused();
      }
    });
  }

  test("calculator result fades and scales in, and keeps the page still", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/size-guide", { waitUntil: "networkidle" });
    const box = page.locator("[data-size-result]");
    await box.scrollIntoViewIfNeeded();
    // Document coordinates: clicking may scroll the window, which is not a layout change.
    const place = () => box.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top + window.scrollY, height: r.height }; });
    const before = await place();
    const footerTop = () => page.locator("footer").evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    const footer = await footerTop();
    const input = page.locator("[data-foot-length]");
    // Every message kind, the longest ones in inches at the narrowest width.
    for (const [unit, value] of [["cm", "27"], ["in", "9"], ["in", "12"], ["cm", "abc"], ["cm", ""]] as const) {
      await page.locator("[data-size-calculator] fieldset label").filter({ hasText: unit === "in" ? "Inches" : "Centimetres" }).click();
      await input.fill(value);
      await page.getByRole("button", { name: "Find my size" }).click();
      const names = await page.locator("[data-size-result] [data-result-kind]").evaluate((el) =>
        el.getAnimations().map((a) => (a as CSSAnimation).animationName),
      );
      expect(names.some((name) => name.includes("result-in")), value).toBe(true);
      await waitForAnimations(page);
      expect(await place(), `${unit} ${value}`).toEqual(before);
      expect(await footerTop(), `${unit} ${value}`).toBe(footer);
    }
  });
});

test.describe("FAQ", () => {
  test("questions open and close by keyboard", async ({ page }) => {
    await page.goto("/faq", { waitUntil: "networkidle" });
    await expect(page.locator("[data-faq] h2")).toHaveCount(faqItems.length);
    const first = page.getByRole("button", { name: faqItems[0].question });
    const second = page.getByRole("button", { name: faqItems[1].question });
    const panel = page.getByRole("region", { name: faqItems[0].question });
    await first.focus();
    await expect(first).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(first).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
    await expect(panel).toContainText(faqItems[0].answer[0]);
    await page.keyboard.press("Space");
    await expect(first).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();
    // Tab moves on to the next question (the closed panel's link is out of the tab order).
    await page.keyboard.press("Tab");
    await expect(second).toBeFocused();
    await page.keyboard.press("Space");
    await expect(second).toHaveAttribute("aria-expanded", "true");
  });
});

test.describe("contact form", () => {
  test("validates, focuses the first error, confirms, and sends and stores nothing", async ({ page }) => {
    await page.goto("/contact", { waitUntil: "networkidle" });
    const storage = () => page.evaluate(() => ({ local: { ...localStorage }, session: { ...sessionStorage } }));
    const before = await storage();
    const sent: string[] = [];
    page.on("request", (request) => {
      if (request.method() !== "GET" || !request.url().startsWith(new URL(page.url()).origin)) sent.push(`${request.method()} ${request.url()}`);
    });

    const form = page.locator("[data-contact-form]");
    await form.getByRole("button", { name: "Send message" }).click();
    await expect(form.locator("[data-field-error]")).toHaveCount(4);
    await expect(form.getByLabel("Name")).toBeFocused();
    await expect(form.getByLabel("Name")).toHaveAttribute("aria-invalid", "true");
    const describedBy = await form.getByLabel("Name").getAttribute("aria-describedby");
    await expect(page.locator(`[id="${describedBy}"]`)).toContainText("Enter your name");

    await form.getByLabel("Name").fill("Sam");
    await form.getByLabel("Email").fill("sam@example");
    await form.getByRole("button", { name: "Send message" }).click();
    await expect(form.getByLabel("Email")).toBeFocused();
    await expect(form.locator("[data-field-error]")).toHaveCount(3);

    await form.getByLabel("Email").fill("sam@example.com");
    await form.getByLabel("Topic").selectOption("Suede care");
    await form.getByLabel("Message").fill("How often should I brush suede?");
    await form.getByRole("button", { name: "Send message" }).click();

    const done = page.locator("[data-contact-done]");
    await expect(done.getByRole("heading", { name: "Thank you, Sam" })).toBeFocused();
    await expect(done).toContainText("Nothing was sent");
    expect(await storage()).toEqual(before);
    expect(sent).toEqual([]);
  });
});

test.describe("branded 404", () => {
  for (const path of ["/no-such-page", "/products/halden", "/collections/boots"]) {
    test(`${path} returns 404 with the branded page`, async ({ page }) => {
      const errors = watchConsole(page, 404);
      const response = await page.goto(path, { waitUntil: "networkidle" });
      expect(response?.status()).toBe(404);
      await expect(page).toHaveTitle("Page not found | Halden");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
      await expect(page.locator("[data-not-found-art]")).toBeVisible();
      await expect(page.getByRole("link", { name: "Shop all shoes" })).toHaveAttribute("href", "/collections/all");
      await expect(page.locator("main").getByRole("link", { name: "Home", exact: true })).toHaveAttribute("href", "/");
      for (const collection of collections) {
        await expect(page.getByRole("navigation", { name: "Collections" }).getByRole("link", { name: collection.title })).toHaveAttribute(
          "href",
          `/collections/${collection.handle}`,
        );
      }
      await expect(page.getByRole("searchbox")).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test("the drawing enters with a short animation and then rests", async ({ page }) => {
    await page.goto("/no-such-page");
    await waitForAnimations(page);
    const shoes = page.locator("[data-not-found-art] g g");
    await expect(shoes).toHaveCount(2);
    for (const opacity of await shoes.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))) expect(opacity).toBe("1");
  });
});

test.describe("content pages, reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const path of ["/about", "/size-guide", "/faq", "/care", "/no-such-page"]) {
    test(`${path}: everything is visible at once and still`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path, { waitUntil: "load" });
      if (path !== "/no-such-page") await expect(page.locator("[data-word-reveal]")).not.toHaveAttribute("data-word-reveal", "whole");
      const report = await page.evaluate(() => {
        const hidden = Array.from(document.querySelectorAll("main *")).filter((el) => {
          const style = getComputedStyle(el);
          return el.tagName !== "INPUT" && style.opacity !== "1" && (el as HTMLElement).offsetParent !== null;
        });
        return {
          hidden: hidden.map((el) => el.outerHTML.slice(0, 80)),
          pending: document.querySelectorAll('[data-reveal="pending"]').length,
          running: document.getAnimations().filter((a) => a.playState === "running").length,
          draw: document.querySelector("[data-timeline]")?.getAttribute("data-draw") ?? null,
          drift: Array.from(document.querySelectorAll("[data-image-slot] > div")).map((el) => (el as HTMLElement).style.transform),
        };
      });
      expect(report.hidden).toEqual([]);
      expect(report.pending).toBe(0);
      expect(report.running).toBe(0);
      expect(report.draw).toBeNull();
      expect(report.drift.every((value) => value === "")).toBe(true);
      if (path === "/about") {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
        await nextFrames(page);
        const drift = await page.locator("[data-image-slot] > div").evaluateAll((els) => els.map((el) => (el as HTMLElement).style.transform));
        expect(drift.every((value) => value === "")).toBe(true);
      }
    });
  }
});

test.describe("content pages, JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("about, size guide and FAQ show all their content", async ({ page }) => {
    await page.goto("/about");
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Quiet shoes in soft suede");
    await expect(page.locator("[data-word-reveal]")).toHaveCSS("opacity", "1");
    for (const step of craftSteps) await expect(page.getByRole("heading", { name: step.title })).toBeVisible();
    await expect(page.locator("[data-timeline-line]")).toHaveCSS("transform", "none");

    await page.goto("/size-guide");
    await expect(page.locator("[data-size-chart] tbody tr")).toHaveCount(sizeChart.length);
    await expect(page.locator("[data-fit-row]")).toHaveCount(products.length);
    await expect(page.locator("[data-size-calculator]")).toBeHidden();

    await page.goto("/faq");
    for (const item of faqItems) await expect(page.getByText(item.answer[0])).toBeVisible();
  });
});
