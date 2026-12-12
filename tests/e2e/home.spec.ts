import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  clsLimit,
  clsSizes,
  horizontalOverflow,
  mode,
  readCls,
  scrollThrough,
  startCls,
  waitForHero,
  watchConsole,
  widths,
} from "./helpers";

const SHOTS = "docs/screenshots/phase-1";
/** Must match --hero-peek in src/styles/tokens.css (8svh). */
const PEEK_SHARE = 0.08;

/** Everything the motion layer may hide or move. */
const MOTION_SELECTOR = "[data-motion-reveal], [data-hero-load], [data-reveal], [data-motion-layer]";

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}

test.describe("home page", () => {
  test("loads with status 200 and no console errors, including a full scroll", async ({ page }) => {
    const errors = watchConsole(page);
    const response = await page.goto("/", { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);
    await waitForHero(page);
    await scrollThrough(page);
    expect(errors).toEqual([]);
  });

  for (const width of [390, 1440]) {
    test(`axe finds 0 violations at ${width} (after every reveal)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/", { waitUntil: "networkidle" });
      await waitForHero(page);
      await scrollThrough(page);
      expect(await axe(page)).toEqual([]);
    });
  }

  test("axe finds 0 violations with the phone menu open", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await waitForHero(page);
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
    await page.waitForTimeout(500);
    expect(await axe(page)).toEqual([]);
  });

  for (const width of widths) {
    test(`no horizontal overflow at ${width}, at load and while scrolling every section`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/", { waitUntil: "networkidle" });
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      let worst = 0;
      await scrollThrough(page, async () => {
        worst = Math.max(worst, await horizontalOverflow(page));
      });
      expect(worst).toBeLessThanOrEqual(0);
    });
  }

  for (const size of clsSizes) {
    const limit = clsLimit(size.width);
    test(`layout shift ${limit.exact ? "is 0" : `is under ${limit.max}`} at ${size.width} (load and full scroll)`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/", { waitUntil: "networkidle" });
      await startCls(page);
      // Fonts first (longer wait allowed, same thresholds): the headline is
      // split only once they are ready, then the load sequence finishes.
      await page.evaluate(() => document.fonts.ready);
      await page.waitForSelector("#hero-title[data-split]", { state: "attached", timeout: 15_000 });
      await waitForHero(page);
      await page.waitForTimeout(300);
      await scrollThrough(page);
      const cls = await readCls(page);
      if (limit.exact) expect(cls).toBe(0);
      else expect(cls).toBeLessThan(limit.max);
    });
  }

  test("hero at 390x844: panel = viewport minus the peek, next section visible", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await waitForHero(page);
    const result = await page.evaluate(() => {
      const panel = document.querySelector("[data-hero-panel]")!.getBoundingClientRect();
      const next = document.querySelector("[data-hero]")!.nextElementSibling!.getBoundingClientRect();
      return { panelHeight: panel.height, nextTop: next.top, viewport: window.innerHeight };
    });
    expect(Math.abs(result.panelHeight - result.viewport * (1 - PEEK_SHARE))).toBeLessThanOrEqual(4);
    expect(result.nextTop).toBeLessThan(result.viewport);
  });

  for (const size of [
    { width: 360, height: 640 },
    { width: 375, height: 667 },
    { width: 390, height: 844 },
    { width: 430, height: 932 },
    { width: 667, height: 375 },
  ]) {
    test(`hero content fits at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/", { waitUntil: "networkidle" });
      await waitForHero(page);
      const box = await page.evaluate(() => {
        const panel = document.querySelector("[data-hero-panel]")!.getBoundingClientRect();
        const actions = document.querySelector("[data-hero-panel] a[href='/collections/court']")!.getBoundingClientRect();
        const title = document.querySelector("#hero-title")!.getBoundingClientRect();
        return { panelBottom: panel.bottom, actionsBottom: actions.bottom, titleTop: title.top, viewport: window.innerHeight };
      });
      // Headline and main button are on the first screen.
      expect(box.titleTop).toBeGreaterThanOrEqual(0);
      expect(box.actionsBottom).toBeLessThanOrEqual(box.viewport);
      // Portrait phones: nothing important in the bottom 80 px of the panel.
      if (size.height > size.width) expect(box.actionsBottom).toBeLessThanOrEqual(box.panelBottom - 80);
    });
  }

  test("the hero image is preloaded with its size set", async ({ page }) => {
    await page.goto("/");
    const preload = page.locator('link[rel="preload"][as="image"]');
    await expect(preload.first()).toHaveAttribute("href", /ashby-stone-hero/);
    const shoe = page.locator("[data-hero-shoe] img");
    await expect(shoe).toHaveAttribute("width", /\d+/);
    await expect(shoe).toHaveAttribute("height", /\d+/);
    await expect(shoe).toHaveAttribute("fetchpriority", "high");
  });

  test("the hero shoe is never faded (opacity 1 throughout the load)", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" });
    const samples: string[] = [];
    for (let i = 0; i < 12; i += 1) {
      samples.push(
        await page
          .locator("[data-hero-shoe]")
          .evaluate((el) => {
            let node: Element | null = el;
            let opacity = 1;
            while (node) {
              opacity *= Number(getComputedStyle(node).opacity);
              node = node.parentElement;
            }
            return String(opacity);
          })
          .catch(() => "1"),
      );
      await page.waitForTimeout(100);
    }
    expect(new Set(samples)).toEqual(new Set(["1"]));
  });

  test("header hides on scroll down and returns on scroll up", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await waitForHero(page);
    const header = page.locator("header").first();
    await expect(header).toHaveAttribute("data-over-hero", "true");
    await page.mouse.wheel(0, 1200);
    await expect(header).toHaveAttribute("data-hidden", "true");
    await expect(header).toHaveAttribute("data-over-hero", "false");
    await page.waitForTimeout(400);
    const hidden = await header.boundingBox();
    expect(hidden!.y + hidden!.height).toBeLessThanOrEqual(1);
    await page.mouse.wheel(0, -300);
    await expect(header).toHaveAttribute("data-hidden", "false");
    await page.waitForTimeout(400);
    expect((await header.boundingBox())!.y).toBe(0);
  });

  test("phone menu: focus trap, Escape, scroll lock, focus returns", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    const button = page.getByRole("button", { name: "Menu", exact: true });
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    const dialog = page.getByRole("dialog", { name: "Menu" });
    await expect(page.getByRole("button", { name: "Close menu" })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");
    // Tab through every item and wrap: focus never leaves the dialog.
    for (let i = 0; i < 9; i += 1) {
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    for (const box of await dialog.locator("a, button").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) {
      expect(box).toBeGreaterThanOrEqual(44);
    }
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  });

  test("marquee pause stops the marquee and the hero shadow drift", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const pause = page.getByRole("button", { name: "Pause motion" });
    await pause.scrollIntoViewIfNeeded();
    await pause.click();
    await expect(page.locator("html")).toHaveAttribute("data-motion-paused", "");
    const states = await page
      .locator("[data-motion-ambient]")
      .evaluateAll((els) =>
        els
          // The scroll cue has already stopped (animation: none) after the scroll.
          .filter((el) => getComputedStyle(el).animationName !== "none")
          .map((el) => getComputedStyle(el).animationPlayState),
      );
    expect(states.length).toBeGreaterThanOrEqual(2);
    expect(new Set(states)).toEqual(new Set(["paused"]));
    await page.getByRole("button", { name: "Play motion" }).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-motion-paused", "");
  });

  test("favourite heart toggles and persists after reload", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const heart = page.getByRole("button", { name: "Save Ashby to favourites" });
    await expect(heart).toHaveAttribute("aria-pressed", "false");
    await heart.click();
    await expect(heart).toHaveAttribute("aria-pressed", "true");
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("button", { name: "Save Ashby to favourites" })).toHaveAttribute("aria-pressed", "true");
  });

  test("colour dots swap the card image", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const card = page.locator("article", { has: page.getByRole("link", { name: "Ashby", exact: true }) });
    await card.getByRole("button", { name: "Espresso" }).click();
    await expect(card.getByRole("button", { name: "Espresso" })).toHaveAttribute("aria-pressed", "true");
    await expect(card.locator('img[data-active="true"]')).toHaveAttribute("src", /ashby-espresso-side/);
  });

  test("new arrivals shows the New and Back in stock products in catalogue order, with their tags", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const cards = page.locator("#new-arrivals article");
    await expect(cards).toHaveCount(6);
    await expect(cards.locator("h3")).toHaveText(["Ashby", "Merrow", "Soren", "Quay", "Marlo", "Tobin"]);
    const expected = ["New", "Back in stock", "New", "New", "New", "New"];
    for (const [index, tag] of expected.entries()) {
      await expect(cards.nth(index)).toContainText(tag);
    }
    // Ellis (Bestseller) and Calder (no tag) are not in the row.
    await expect(page.locator("#new-arrivals").getByRole("link", { name: "Ellis", exact: true })).toHaveCount(0);
    await expect(page.locator("#new-arrivals").getByRole("link", { name: "Calder", exact: true })).toHaveCount(0);
  });

  test("new arrivals row scrolls with the arrow keys and the progress bar follows", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    const row = page.getByRole("region", { name: /scroll sideways/ });
    await row.scrollIntoViewIfNeeded();
    const before = await page.locator("#new-arrivals [aria-hidden] span").evaluate((el) => getComputedStyle(el).transform);
    await row.focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(700);
    expect(await row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    const after = await page.locator("#new-arrivals [aria-hidden] span").evaluate((el) => getComputedStyle(el).transform);
    expect(after).not.toBe(before);
  });

  test("newsletter validates and thanks inline without any request", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const requests: string[] = [];
    page.on("request", (request) => {
      if (request.method() !== "GET") requests.push(`${request.method()} ${request.url()}`);
    });
    const email = page.getByLabel("Email");
    await email.scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Sign up" }).click();
    await expect(page.getByText("Enter your email address.")).toBeVisible();
    await email.fill("not-an-email");
    await page.getByRole("button", { name: "Sign up" }).click();
    await expect(page.getByText("Enter an email address like name@example.com.")).toBeVisible();
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await email.fill("name@example.com");
    await page.getByRole("button", { name: "Sign up" }).click();
    await expect(page.getByRole("status")).toContainText("nothing was sent");
    expect(requests).toEqual([]);
    expect(await page.evaluate(() => JSON.stringify(localStorage).includes("example.com"))).toBe(false);
  });

  test("the concept notice is visible in the footer and the phone menu, in the exact wording", async ({ page }) => {
    const notice = "Concept store by Ecom Elevate. No real orders.";
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("footer").getByText(notice, { exact: true })).toBeVisible();
    await waitForHero(page);
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Menu" }).getByText(notice, { exact: true })).toBeVisible();
  });
});

test.describe("home page, reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("every section and word is visible at once, and nothing keeps a transform", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "load" });
    // No scrolling and no waiting: everything that motion could hide is already at opacity 1.
    const hidden = await page.locator(MOTION_SELECTOR).evaluateAll((els) =>
      els.filter((el) => getComputedStyle(el).opacity !== "1").map((el) => el.outerHTML.slice(0, 80)),
    );
    expect(hidden).toEqual([]);
    for (const name of ["Three collections", "New arrivals", "Notes from Halden"]) {
      await expect(page.getByRole("heading", { name })).toBeVisible();
    }
    await expect(page.locator("#hero-title [aria-hidden] span span")).toHaveCount(6);
    await page.waitForTimeout(1000);
    const moved = await page.locator(MOTION_SELECTOR).evaluateAll((els) =>
      els
        .filter((el) => {
          const t = getComputedStyle(el).transform;
          return t !== "none" && t !== "matrix(1, 0, 0, 1, 0, 0)";
        })
        .map((el) => `${el.outerHTML.slice(0, 80)} -> ${getComputedStyle(el).transform}`),
    );
    expect(moved).toEqual([]);
    // The header is solid and does not hide.
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(300);
    expect((await page.locator("header").first().boundingBox())!.y).toBe(0);
    // The marquee is static and its pause button is hidden.
    await expect(page.getByRole("button", { name: "Pause motion" })).toBeHidden();
  });
});

test.describe("home page, JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("all content is visible", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.classList.contains("js"))).toBe(false);
    const hidden = await page.locator(MOTION_SELECTOR).evaluateAll((els) =>
      els.filter((el) => getComputedStyle(el).opacity !== "1").map((el) => el.outerHTML.slice(0, 80)),
    );
    expect(hidden).toEqual([]);
    await expect(page.getByRole("heading", { level: 1, name: "Soft suede, made to wear in." })).toBeVisible();
    // Without script the headline stays one run of text (never split), shown.
    await expect(page.locator("#hero-title > [aria-hidden]")).toHaveCSS("opacity", "1");
    for (const name of ["Three collections", "New arrivals", "Notes from Halden"]) {
      await expect(page.getByRole("heading", { name })).toBeVisible();
    }
    await expect(page.locator("[data-hero-shoe]")).toHaveCSS("transform", "none");
  });
});

test.describe("production only: screenshots and videos", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(mode(testInfo) !== "start", "records the production build");
  });

  for (const size of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    test(`screenshots at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/", { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await waitForHero(page);
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${SHOTS}/hero-after-load-${size.width}.png` });

      await page.evaluate((y) => window.scrollTo(0, y), Math.round(size.height * 0.45));
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${SHOTS}/hero-mid-scroll-${size.width}.png` });

      await scrollThrough(page);
      for (const [name, selector] of [
        ["bento", "section[aria-labelledby='collections-title']"],
        ["new-arrivals", "#new-arrivals"],
        ["footer", "footer"],
      ] as const) {
        await page.locator(selector).scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        await page.locator(selector).screenshot({ path: `${SHOTS}/${name}-${size.width}.png` });
      }

      if (size.width < 768) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.getByRole("button", { name: "Menu", exact: true }).click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${SHOTS}/menu-open-${size.width}.png` });
      }
    });

    test(`video at ${size.width}x${size.height}: load sequence and a slow scroll to the footer`, async ({ browser }) => {
      test.setTimeout(60_000);
      const context = await browser.newContext({
        viewport: size,
        recordVideo: { dir: "test-results/videos", size },
      });
      const page = await context.newPage();
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(2800);
      const total = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
      const steps = 70;
      for (let i = 1; i <= steps; i += 1) {
        await page.evaluate((y) => window.scrollTo(0, y), Math.round((total * i) / steps));
        await page.waitForTimeout(100);
      }
      await page.waitForTimeout(1000);
      const video = page.video();
      await context.close();
      await video?.saveAs(`${SHOTS}/home-${size.width}x${size.height}.webm`);
    });
  }
});
