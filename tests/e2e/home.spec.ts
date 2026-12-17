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
import { motionScene } from "../../src/lib/motion";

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

  test("hero at 390x844: the panel is the viewport minus the peek, inside the first screen, next section visible", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await waitForHero(page);
    const result = await page.evaluate(() => {
      const hero = document.querySelector("[data-hero]")!;
      const panel = document.querySelector("[data-hero-panel]")!.getBoundingClientRect();
      const next = hero.nextElementSibling!.getBoundingClientRect();
      return { panelHeight: panel.height, panelBottom: panel.bottom, nextTop: next.top, viewport: window.innerHeight };
    });
    expect(Math.abs(result.panelHeight - result.viewport * (1 - PEEK_SHARE))).toBeLessThanOrEqual(4);
    expect(result.panelBottom).toBeLessThanOrEqual(result.viewport);
    expect(result.nextTop).toBeLessThan(result.viewport);
  });

  test("hero panel: inset, rounded, Sand to Oatmeal gradient, clipped; the header sits over its top", { tag: "@smoke" }, async ({ page }) => {
    for (const [width, radius] of [[390, "28px"], [1440, "36px"]] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/", { waitUntil: "networkidle" });
      await waitForHero(page);
      const panel = page.locator("[data-hero-panel]");
      const style = await panel.evaluate((el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const header = document.querySelector("header")!.getBoundingClientRect();
        return { radius: s.borderTopLeftRadius, overflow: s.overflow, image: s.backgroundImage, left: r.left, top: r.top, right: innerWidth - r.right, headerBottom: header.bottom };
      });
      expect(style.radius, `${width}`).toBe(radius);
      expect(style.overflow).toBe("clip");
      expect(style.image).toMatch(/^linear-gradient\(160deg/);
      expect(style.left).toBe(8);
      expect(style.top).toBe(8);
      expect(Math.round(style.right)).toBeGreaterThanOrEqual(8);
      expect(style.headerBottom).toBeGreaterThan(style.top);
    }
  });

  // Portrait phones. (Landscape phones scroll to the buttons: a wordmark at
  // 92% of the width is too tall for a 375 px high screen.)
  for (const size of [
    { width: 360, height: 640 },
    { width: 375, height: 667 },
    { width: 390, height: 844 },
    { width: 430, height: 932 },
  ]) {
    test(`hero headline, buttons and collection links fit at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/", { waitUntil: "networkidle" });
      await waitForHero(page);
      const box = await page.evaluate(() => {
        const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        return {
          titleTop: rect("#hero-title").top,
          actionsBottom: rect("[data-hero] a[href='/size-guide']").bottom,
          linksBottom: rect("[data-hero-collections]").bottom,
          viewport: window.innerHeight,
        };
      });
      expect(box.titleTop).toBeGreaterThanOrEqual(0);
      expect(box.actionsBottom).toBeLessThanOrEqual(box.viewport);
      expect(box.linksBottom).toBeLessThanOrEqual(box.viewport);
    });
  }

  test("hero: wordmark, shoe, headline, buttons and collection links; no eyebrow, chips or extra copy; all on the first 390x844 screen", { tag: "@smoke" }, async ({ page, request }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await waitForHero(page);
    const hero = page.locator("[data-hero]");
    await expect(hero.locator("[data-hero-chip]")).toHaveCount(0);
    await expect(hero).not.toContainText("Court collection");
    // The only paragraph is the collections label (no eyebrow, no sentence).
    // On phones it is visually hidden: the collections section's heading
    // "Three collections" follows right below, so it is not shown twice.
    await expect(hero.locator("p")).toHaveText(["Three collections"]);
    expect((await hero.locator("p").boundingBox())!.width).toBeLessThanOrEqual(1);
    await expect(hero.getByRole("list", { name: "Three collections" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Soft suede, made to wear in.");
    await expect(hero.locator("[data-hero-wordmark]")).toHaveAttribute("aria-hidden", "true");
    await expect(hero.locator("[data-hero-wordmark]")).toHaveText("HALDEN");
    const links = hero.locator("[data-hero-collections] a");
    await expect(links).toHaveText(["Court", "Loafer", "Cork"]);
    const hrefs = await links.evaluateAll((els) => els.map((el) => el.getAttribute("href")));
    expect(hrefs).toEqual(["/collections/court", "/collections/loafer", "/collections/cork"]);
    for (const href of hrefs) expect((await request.get(href!)).status(), href!).toBe(200);
    const boxes = await page.evaluate(() => {
      const rect = (selector: string) => {
        const r = document.querySelector(selector)!.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, height: r.height };
      };
      return {
        wordmark: rect("[data-hero-wordmark]"),
        shoe: rect("[data-hero-tilt]"),
        title: rect("#hero-title"),
        shop: rect("[data-hero] a[href='/collections/court']"),
        guide: rect("[data-hero] a[href='/size-guide']"),
        links: rect("[data-hero-collections]"),
        viewport: window.innerHeight,
      };
    });
    // The shoe and its shadow sit inside the panel, clear of its rounded corners.
    const clip = await page.evaluate(() => {
      const panel = document.querySelector("[data-hero-panel]")!;
      const p = panel.getBoundingClientRect();
      const radius = parseFloat(getComputedStyle(panel).borderTopLeftRadius);
      const shoe = document.querySelector("[data-hero-tilt]")!.getBoundingClientRect();
      const shadow = document.querySelector("[data-hero-shadow]")!.getBoundingClientRect();
      return { p, radius, shoe, shadow };
    });
    for (const [name, r] of [["shoe", clip.shoe], ["shadow", clip.shadow]] as const) {
      expect(r.left, name).toBeGreaterThanOrEqual(clip.p.left);
      expect(r.right, name).toBeLessThanOrEqual(clip.p.right);
      expect(r.top, name).toBeGreaterThanOrEqual(clip.p.top + clip.radius);
      expect(r.bottom, name).toBeLessThanOrEqual(clip.p.bottom - clip.radius);
    }
    for (const [name, box] of Object.entries(boxes)) {
      if (typeof box === "number") continue;
      expect(box.top, name).toBeGreaterThanOrEqual(0);
      expect(box.bottom, name).toBeLessThanOrEqual(boxes.viewport);
    }
    // The shoe sits in front of the wordmark and overlaps its lower part.
    expect(boxes.shoe.top).toBeLessThan(boxes.wordmark.bottom);
    expect(boxes.shoe.top).toBeGreaterThan(boxes.wordmark.top);
  });

  test("hero wordmark spans 92% (91.5% to 92.5%) of the panel's content width, centred, at 320, 390, 768, 1440 and 1920", async ({ page }) => {
    for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/", { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await waitForHero(page);
      const m = await page.evaluate(() => {
        const letters = [...document.querySelectorAll("[data-hero-letter]")].map((el) => el.getBoundingClientRect());
        const left = Math.min(...letters.map((r) => r.left));
        const right = Math.max(...letters.map((r) => r.right));
        const inner = document.querySelector<HTMLElement>("[data-hero-panel]")!;
        const style = getComputedStyle(inner);
        const box = inner.getBoundingClientRect();
        const contentLeft = box.left + parseFloat(style.paddingLeft);
        const content = box.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        return { share: (right - left) / content, offset: (left + right) / 2 - (contentLeft + content / 2) };
      });
      expect(m.share, `${width}`).toBeGreaterThanOrEqual(0.915);
      expect(m.share, `${width}`).toBeLessThanOrEqual(0.925);
      expect(Math.abs(m.offset), `${width}`).toBeLessThan(width * 0.02);
    }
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

  test("nothing loops: no endless CSS animation, no pause control, no idle animation frames", { tag: "@smoke" }, async ({ page }) => {
    // Count every requestAnimationFrame callback the page runs, except GSAP
    // ScrollTrigger's built-in keep-alive (`_rafBugFix`: an empty callback that
    // only asks for the next frame while ScrollTrigger is enabled; it moves
    // nothing and cannot be turned off without disabling every scroll scene).
    await page.addInitScript(() => {
      const w = window as unknown as { __rafCalls: number };
      w.__rafCalls = 0;
      const keepAlive = /^function\s*[\w$]*\(\)\s*\{\s*return\s+[\w$]+\s*&&\s*requestAnimationFrame\([\w$]+\);?\s*\}$/;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) => {
        const counted = !keepAlive.test(callback.toString());
        return raf((time) => {
          if (counted) w.__rafCalls += 1;
          callback(time);
        });
      };
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await waitForHero(page);
    await scrollThrough(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await waitForAnimations(page);
    const endless = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations === Infinity)
        .map((animation) => (animation as CSSAnimation).animationName ?? String(animation)),
    );
    expect(endless).toEqual([]);
    await expect(page.getByRole("button", { name: /pause motion|play motion/i })).toHaveCount(0);
    expect(await page.locator("[data-motion-paused], [data-motion-ambient]").count()).toBe(0);
    // Once everything has settled, frames stop: count them over 500 ms windows
    // until one is quiet (GSAP's ticker sleeps about 2 s after its last tween).
    // ScrollTrigger's own scroll check runs every 250 ms (2 frames a window);
    // an endless loop would be about 30.
    const framesIn500ms = () =>
      page.evaluate(async () => {
        const w = window as unknown as { __rafCalls: number };
        const start = w.__rafCalls;
        await new Promise((resolve) => setTimeout(resolve, 500));
        return w.__rafCalls - start;
      });
    await expect.poll(framesIn500ms, { timeout: 8000 }).toBeLessThanOrEqual(3);
  });

  test("marquee slides only with the page scroll, never by itself", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await waitForHero(page);
    const track = page.locator("[data-marquee-track]");
    const x = () => track.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
    await track.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight / 2));
    await expect.poll(x).toBeLessThan(0);
    const resting = await x();
    // Checks that nothing happens: a fixed wait.
    await page.waitForTimeout(1500);
    expect(await x()).toBe(resting);
    await page.mouse.wheel(0, 200);
    await expect.poll(x).toBeLessThan(resting);
    // One group is wider than the screen plus the longest slide, so no gap shows.
    for (const width of [320, 1920]) {
      await page.setViewportSize({ width, height: 1080 });
      const fit = await track.evaluate((el) => {
        const frame = el.parentElement!.getBoundingClientRect();
        return { group: el.firstElementChild!.getBoundingClientRect().width, frame: frame.width, height: frame.height, viewport: innerHeight };
      });
      expect(fit.group, `${width}`).toBeGreaterThan(fit.frame + (fit.viewport + fit.height) * motionScene.marquee.scrollRatio);
    }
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

  test("hero headline: two lines, \"Soft suede,\" and \"made to wear in.\", copy bottom left and links bottom right on desktop", async ({ page }) => {
    for (const [width, height] of [[1024, 768], [1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/", { waitUntil: "networkidle" });
      await waitForHero(page);
      await page.locator("#hero-title[data-split]").waitFor({ state: "attached" });
      const m = await page.evaluate(() => {
        const lines = [...document.querySelectorAll("#hero-title [data-hero-line]")].map((el) => el.textContent);
        const tops = new Set([...document.querySelectorAll("[data-hero-word]")].map((el) => Math.round(el.getBoundingClientRect().top)));
        const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        return { lines, rows: tops.size, title: rect("#hero-title"), links: rect("[data-hero-collections]"), shoe: rect("[data-hero-tilt]") };
      });
      expect(m.lines, `${width}`).toEqual(["Soft suede,", "made to wear in."]);
      expect(m.rows, `${width}`).toBe(2);
      // Copy left of the shoe, links right of it.
      expect(m.title.right, `${width}`).toBeLessThanOrEqual(m.shoe.left + 1);
      expect(m.links.left, `${width}`).toBeGreaterThanOrEqual(m.shoe.right - 1);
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

test.describe("footer layout", () => {
  test("a wrapped help link reads as one row, clear of its neighbours (390)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    const m = await page.evaluate(() => {
      const text = (label: string) => {
        const link = [...document.querySelectorAll("footer nav a")].find((el) => el.textContent === label)!;
        const range = document.createRange();
        range.selectNodeContents(link);
        const rects = [...range.getClientRects()];
        return { top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom)), lines: new Set(rects.map((r) => Math.round(r.top))).size };
      };
      return { before: text("Fit notes"), shipping: text("Shipping and returns"), after: text("Care") };
    });
    // The gap between text lines of different rows is clearly larger than inside the wrapped row.
    expect(m.shipping.top - m.before.bottom).toBeGreaterThanOrEqual(16);
    expect(m.after.top - m.shipping.bottom).toBeGreaterThanOrEqual(16);
  });

  for (const width of [390, 1440]) {
    test(`the bottom bar rule and notice line up with the footer content at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/", { waitUntil: "networkidle" });
      const m = await page.evaluate(() => {
        const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const notice = rect("footer [data-footer-notice]");
        const lead = rect("footer h2");
        const nav = rect("footer nav[aria-label='Footer']");
        const style = getComputedStyle(document.querySelector("footer [data-footer-notice]")!);
        return { left: notice.left, right: notice.right, contentLeft: lead.left, contentRight: nav.right, rule: style.borderTopWidth };
      });
      expect(m.rule).toBe("1px");
      expect(Math.abs(m.left - m.contentLeft)).toBeLessThanOrEqual(1);
      expect(Math.abs(m.right - m.contentRight)).toBeLessThanOrEqual(1);
    });
  }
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
    await expect(page.locator("#hero-title [data-hero-word]")).toHaveCount(6);
    await expect(page.locator("[data-hero-letter]").first()).toBeVisible();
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
    // The marquee is still.
    await expect(page.locator("[data-marquee-track]")).toHaveCSS("transform", "none");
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
