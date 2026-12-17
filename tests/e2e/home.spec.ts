import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  clsLimit,
  clsSizes,
  horizontalOverflow,
  readCls,
  readShifts,
  scrollThrough,
  startCls,
  waitForAnimations,
  waitForHero,
  watchConsole,
  widths,
} from "./helpers";

/** Must match --hero-peek in src/styles/tokens.css (8svh). */
const PEEK_SHARE = 0.08;

/** Everything the motion layer may hide or move. */
const MOTION_SELECTOR = "[data-motion-reveal], [data-hero-load], [data-reveal], [data-motion-layer]";

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}

test.describe("home page", () => {
  test("loads with status 200 and no console errors, including a full scroll", { tag: "@smoke" }, async ({ page }) => {
    const errors = watchConsole(page);
    const response = await page.goto("/", { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);
    await waitForHero(page);
    await scrollThrough(page);
    expect(errors).toEqual([]);
  });

  for (const width of [390, 1440]) {
    test(`axe finds 0 violations at ${width} (after every reveal)`, { tag: "@smoke" }, async ({ page }) => {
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
    await waitForAnimations(page);
    expect(await axe(page)).toEqual([]);
  });

  for (const width of widths) {
    test(`no horizontal overflow at ${width}, at load and while scrolling every section`, { tag: width <= 390 ? "@smoke" : [] }, async ({ page }) => {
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
    test(`layout shift ${limit.exact ? "is 0" : `is under ${limit.max}`} at ${size.width} (load and full scroll)`, { tag: "@smoke" }, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/", { waitUntil: "networkidle" });
      await startCls(page);
      // Fonts first (longer wait allowed, same thresholds): the headline is
      // split only once they are ready, then the load sequence finishes.
      await page.evaluate(() => document.fonts.ready);
      await page.waitForSelector("#hero-title[data-split]", { state: "attached", timeout: 15_000 });
      await waitForHero(page);
      await scrollThrough(page);
      const cls = await readCls(page);
      const shifts = await readShifts(page);
      if (limit.exact) expect(cls, shifts).toBe(0);
      else expect(cls, shifts).toBeLessThan(limit.max);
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

  test("hero: no eyebrow, no chips; headline, sentence, shoe and both buttons on the first 390x844 screen", { tag: "@smoke" }, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await waitForHero(page);
    const hero = page.locator("[data-hero]");
    await expect(hero.locator("[data-hero-chip], ul, li")).toHaveCount(0);
    await expect(hero).not.toContainText("Court collection");
    const boxes = await page.evaluate(() => {
      const rect = (selector: string) => {
        const r = document.querySelector(selector)!.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, height: r.height };
      };
      return {
        title: rect("#hero-title"),
        lede: rect("[data-hero] p"),
        shoe: rect("[data-hero-shoe] img"),
        shop: rect("[data-hero] a[href='/collections/court']"),
        guide: rect("[data-hero] a[href='/size-guide']"),
        viewport: window.innerHeight,
      };
    });
    for (const [name, box] of Object.entries(boxes)) {
      if (typeof box === "number") continue;
      expect(box.top, name).toBeGreaterThanOrEqual(0);
      expect(box.bottom, name).toBeLessThanOrEqual(boxes.viewport);
    }
    expect(boxes.shoe.height).toBeGreaterThan(0);
  });

  test("promise strip: hairline rules, no card backgrounds or icons, links resolve", { tag: "@smoke" }, async ({ page, request }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const strip = page.locator("[data-promise-strip]");
    await strip.scrollIntoViewIfNeeded();
    await expect(strip.locator("> li")).toHaveCount(4);
    await expect(strip.locator("svg, img")).toHaveCount(0);
    const boxed = await strip.locator("li, li *").evaluateAll((els) => {
      // A plain new element's computed background is the transparent value.
      const probe = document.body.appendChild(document.createElement("div"));
      const clear = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return els
        .filter((el) => {
          const style = getComputedStyle(el);
          const tinted = style.backgroundColor !== clear && !el.hasAttribute("data-promise-rule");
          return tinted || style.borderRadius !== "0px" || style.backgroundImage !== "none";
        })
        .map((el) => el.outerHTML.slice(0, 80));
    });
    expect(boxed).toEqual([]);
    await expect(strip.locator("[data-promise-rule]")).toHaveCount(4);
    const links = await strip.locator("a").evaluateAll((els) => els.map((el) => el.getAttribute("href")));
    expect(links).toEqual(["/shipping-returns", "/size-guide", "/care"]);
    for (const href of links) expect((await request.get(href!)).status(), href!).toBe(200);
  });

  test("the hero image is preloaded with its size set", async ({ page }) => {
    await page.goto("/");
    const preload = page.locator('link[rel="preload"][as="image"]');
    // An optimised raster image is preloaded with imagesrcset (no href).
    const target = await preload.first().evaluate((el) => el.getAttribute("href") ?? el.getAttribute("imagesrcset") ?? "");
    expect(target).toMatch(/ashby-stone-hero/);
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
    await expect.poll(async () => { const box = (await header.boundingBox())!; return box.y + box.height; }).toBeLessThanOrEqual(1);
    await page.mouse.wheel(0, -300);
    await expect(header).toHaveAttribute("data-hidden", "false");
    await expect.poll(async () => (await header.boundingBox())!.y).toBe(0);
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
    const before = await page.getByTestId("new-arrivals-progress").locator("span").evaluate((el) => getComputedStyle(el).transform);
    await row.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    const bar = page.getByTestId("new-arrivals-progress").locator("span");
    await expect.poll(() => bar.evaluate((el) => getComputedStyle(el).transform)).not.toBe(before);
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
    await expect(page.locator("footer").getByRole("status")).toContainText("nothing was sent");
    expect(requests).toEqual([]);
    expect(await page.evaluate(() => JSON.stringify(localStorage).includes("example.com"))).toBe(false);
  });

  test("the concept notice is visible in the footer and the phone menu, in the exact wording", async ({ page }) => {
    const notice = "Concept store by Ecom Elevate. No real orders.";
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    // Footer: one small line in the bottom bar; the old second line is gone.
    await expect(page.locator("footer [data-footer-notice]")).toHaveText(notice);
    await expect(page.locator("footer [data-footer-notice]")).toBeVisible();
    await expect(page.locator("footer").getByText(notice, { exact: true })).toHaveCount(1);
    await expect(page.locator("footer").getByText("Halden is an invented brand")).toHaveCount(0);
    await waitForHero(page);
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Menu" }).getByText(notice, { exact: true })).toBeVisible();
  });

  test("desktop hero headline wraps onto two lines and the copy is centred on the stage", async ({ page }) => {
    for (const [width, height] of [[1280, 800], [1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/", { waitUntil: "networkidle" });
      await waitForHero(page);
      await page.locator("#hero-title[data-split]").waitFor({ state: "attached" });
      const m = await page.evaluate(() => {
        const title = document.querySelector("#hero-title")!;
        const words = [...title.querySelectorAll("[data-hero-word]")];
        const lines = new Set(words.map((el) => Math.round((el.parentElement as HTMLElement).offsetTop))).size;
        const copy = title.parentElement!.getBoundingClientRect();
        const actions = title.closest("[data-hero-panel]")!.querySelector("a")!.getBoundingClientRect();
        const stage = title.closest("[data-hero-panel]")!.querySelector("[data-hero-tilt]")!.getBoundingClientRect();
        return { lines, blockMid: (copy.top + actions.bottom) / 2, stageMid: stage.top + stage.height / 2 };
      });
      expect(m.lines, `${width}`).toBe(2);
      expect(Math.abs(m.blockMid - m.stageMid), `${width}`).toBeLessThan(48);
    }
  });

  test("footer order: social sits under the newsletter, link columns after (phone) or beside (desktop)", async ({ page }) => {
    const box = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
    const news = "footer h2:has-text('Notes from Halden')";
    const social = "footer #footer-social-title";
    const nav = "footer nav[aria-label='Footer']";
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    let [n, s, l] = [await box(news), await box(social), await box(nav)];
    expect(n.y).toBeLessThan(s.y);
    expect(s.y).toBeLessThan(l.y);
    await page.setViewportSize({ width: 1440, height: 900 });
    [n, s, l] = [await box(news), await box(social), await box(nav)];
    expect(s.y).toBeGreaterThan(n.y);
    expect(Math.abs(s.x - n.x)).toBeLessThan(2);
    expect(l.x).toBeGreaterThan(s.x + s.width);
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
    // The promise rules are drawn in full at once.
    const rules = await page.locator("[data-promise-rule]").evaluateAll((els) => els.map((el) => getComputedStyle(el).transform));
    expect(rules.every((value) => value === "none")).toBe(true);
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
