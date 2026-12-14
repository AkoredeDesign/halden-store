import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { products } from "../../src/data/products";
import { getReviews, REVIEWS_SAMPLE_DATE, REVIEWS_SPAN_DAYS, reviews } from "../../src/data/reviews";
import {
  filterReviews,
  fitSummaryText,
  formatAverage,
  NO_REVIEW_FILTERS,
  ratingSummary,
  ratingText,
  REVIEWS_PAGE_SIZE,
  sortReviews,
  summarizeReviews,
  type ReviewSort,
} from "../../src/lib/reviews";
import { clsLimit, clsSizes, horizontalOverflow, nextFrames, readCls, readShifts, startCls, waitForAnimations, widths } from "./helpers";

/**
 * Reviews (Phase 5). Sample content, labelled; expectations come from the
 * typed data in src/data/reviews.ts and the selectors in src/lib/reviews.ts.
 */

test.describe("sample review data", () => {
  test("every review points at a real product, colour and size; ratings are 1 to 5", () => {
    const handles = new Set(products.map((product) => product.handle));
    const ids = new Set<string>();
    for (const review of reviews) {
      expect(handles.has(review.productHandle), review.id).toBe(true);
      const product = products.find((item) => item.handle === review.productHandle)!;
      expect([1, 2, 3, 4, 5], review.id).toContain(review.rating);
      expect(product.variants.some((v) => v.size === review.size), `${review.id} size`).toBe(true);
      expect(product.colours.map((c) => c.handle), `${review.id} colour`).toContain(review.colour);
      expect(["runs-small", "true-to-size", "runs-large"], review.id).toContain(review.fit);
      expect(review.reviewer, review.id).toMatch(/^[A-Z][a-z]+ [A-Z]\.$/);
      expect(review.title.length, review.id).toBeGreaterThan(0);
      expect(review.body.length, review.id).toBeGreaterThan(20);
      expect(review.helpfulBase, review.id).toBeGreaterThanOrEqual(0);
      expect(ids.has(review.id), `${review.id} unique`).toBe(false);
      ids.add(review.id);
    }
  });

  test("about 70 reviews, 6 to 10 per product, dated within 8 months of the sample date", () => {
    expect(reviews.length).toBeGreaterThanOrEqual(65);
    expect(reviews.length).toBeLessThanOrEqual(75);
    for (const product of products) {
      const count = reviews.filter((review) => review.productHandle === product.handle).length;
      expect(count, product.handle).toBeGreaterThanOrEqual(6);
      expect(count, product.handle).toBeLessThanOrEqual(10);
    }
    const sample = Date.parse(REVIEWS_SAMPLE_DATE);
    for (const review of reviews) {
      const days = (sample - Date.parse(review.date)) / 86_400_000;
      expect(days, review.id).toBeGreaterThanOrEqual(0);
      expect(days, review.id).toBeLessThanOrEqual(REVIEWS_SPAN_DAYS);
    }
  });

  test("a realistic spread: mostly 4 and 5 stars, some 3, a few 2 and 1", () => {
    const share = (rating: number) => reviews.filter((review) => review.rating === rating).length / reviews.length;
    expect(share(5) + share(4)).toBeGreaterThan(0.65);
    expect(share(5) + share(4)).toBeLessThan(0.9);
    expect(share(3)).toBeGreaterThan(0.05);
    expect(share(2)).toBeGreaterThan(0);
    expect(share(1)).toBeGreaterThan(0);
    for (const product of products) {
      const own = reviews.filter((review) => review.productHandle === product.handle);
      expect(own.some((review) => review.rating <= 3), `${product.handle} has a critical review`).toBe(true);
    }
  });

  test("fit answers agree with the fit notes", () => {
    for (const product of products) {
      const { most } = summarizeReviews(reviews.filter((review) => review.productHandle === product.handle)).fit;
      const expected = product.fit === -1 ? "runs-small" : product.fit === 1 ? "runs-large" : "true-to-size";
      expect(most.fit, product.handle).toBe(expected);
    }
  });

  test("no badges or claims that suggest real customers", () => {
    for (const review of reviews) {
      expect(`${review.title} ${review.body}`, review.id).not.toMatch(/verified|purchase confirmed|best|halden/i);
    }
  });

  test("selectors compute the average and the distribution from the data", () => {
    const ashby = reviews.filter((review) => review.productHandle === "ashby");
    const total = ashby.reduce((sum, review) => sum + review.rating, 0);
    expect(ratingSummary(ashby)).toEqual({ count: ashby.length, average: Math.round((total / ashby.length) * 10) / 10 });
    const summary = summarizeReviews(ashby);
    expect(summary.distribution.map((row) => row.rating)).toEqual([5, 4, 3, 2, 1]);
    expect(summary.distribution.reduce((sum, row) => sum + row.count, 0)).toBe(ashby.length);
    expect(summary.fit.shares.reduce((sum, row) => sum + row.count, 0)).toBe(ashby.length);
  });
});

/* ---------------------------------------------------------------------
 * Product page reviews section
 * ------------------------------------------------------------------- */

const LABEL = "Sample reviews, concept store";

async function open(page: Page, path: string) {
  const response = await page.goto(path, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-product-ready]", { state: "attached" });
  // The section's effects have run (play state set, or "done" under reduced motion).
  await page.waitForSelector("[data-review-summary][data-play]", { state: "attached" });
  return response;
}

/** Scrolls the reviews into view and waits for the entry motion to finish. */
async function toReviews(page: Page) {
  await page.locator("#reviews-heading").scrollIntoViewIfNeeded();
  await page.locator("[data-review-list]").scrollIntoViewIfNeeded();
  await expect(page.locator("[data-review-list]")).not.toHaveAttribute("data-play", "pending");
  await waitForAnimations(page);
}

const ids = (page: Page) =>
  page.locator("[data-review-list] article").evaluateAll((els) => els.map((el) => el.getAttribute("data-review-id")));

const section = (page: Page) => page.locator("[data-reviews-section]");

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}

test.describe("reviews, smoke", () => {
  test("/products/ashby: labelled section, summary from the data, no review markup", { tag: "@smoke" }, async ({ page }) => {
    const own = getReviews("ashby");
    const summary = summarizeReviews(own);
    await open(page, "/products/ashby");
    await expect(section(page).getByRole("heading", { level: 2, name: "Reviews" })).toBeVisible();
    await expect(section(page).locator("[data-sample-label]")).toHaveText(LABEL);
    await expect(section(page).locator("[data-sample-label]")).toBeVisible();
    await expect(page.locator("[data-average]")).toHaveText(formatAverage(summary.average));
    await expect(section(page).getByText(ratingText(summary))).toBeAttached();
    await expect(page.locator("[data-review-list] article")).toHaveCount(REVIEWS_PAGE_SIZE);
    await expect(page.locator('script[type="application/ld+json"], [itemtype*="schema.org"], [itemprop]')).toHaveCount(0);
    expect(await page.content()).not.toMatch(/AggregateRating|"@type":\s*"Review"|verified/i);
  });
});

test.describe("reviews section", () => {
  test("every product: the label, the average, the count, the bars and the fit meter match the data", async ({ page }) => {
    for (const product of products) {
      const own = getReviews(product.handle);
      const summary = summarizeReviews(own);
      await open(page, `/products/${product.handle}`);
      await expect(section(page).locator("[data-sample-label]"), product.handle).toHaveText(LABEL);
      await expect(page.locator("[data-average]"), product.handle).toHaveText(formatAverage(summary.average));
      await expect(section(page).getByText(`Based on ${own.length} sample reviews`)).toBeVisible();
      for (const row of summary.distribution) {
        await expect(page.locator(`[data-rating-bar="${row.rating}"]`), `${product.handle} ${row.rating}`).toContainText(String(row.count));
      }
      await expect(page.locator("[data-fit-summary]")).toHaveText(fitSummaryText(summary));
      for (const share of summary.fit.shares) {
        await expect(page.locator(`[data-fit-share="${share.fit}"]`)).toContainText(`${share.percent}%`);
      }
      // The rating under the title, read as one sentence.
      await expect(page.locator("[data-rating-link]")).toContainText(ratingText(summary));
      await expect(page.locator("[data-rating-link]")).toContainText(`${formatAverage(summary.average)} · ${own.length} sample reviews`);
    }
  });

  test("product cards show the stars and the sample count, read as a sentence, without changing height", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/collections/all", { waitUntil: "networkidle" });
    const cards = page.locator("article").filter({ has: page.locator("[data-card-rating]") });
    await expect(cards).toHaveCount(products.length);
    for (const product of products) {
      const summary = ratingSummary(getReviews(product.handle));
      const card = cards.filter({ has: page.getByRole("link", { name: product.title, exact: true }) });
      await expect(card.locator("[data-card-rating]")).toContainText(`${formatAverage(summary.average)} (${summary.count})`);
      await expect(card.locator("[data-card-rating] .visually-hidden")).toHaveText(ratingText(summary));
      await expect(card.locator("[data-card-rating] [data-stars]")).toHaveAttribute("aria-hidden", "true");
    }
    // Same rating line height on every card.
    const heights = await page.locator("[data-card-rating]").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    expect(new Set(heights).size).toBe(1);
  });

  test("the rating under the title moves to the reviews and focuses their heading", async ({ page }) => {
    await open(page, "/products/ashby");
    await page.locator("[data-rating-link]").click();
    await expect(page.locator("#reviews-heading")).toBeFocused();
    await expect(page.locator("#reviews-heading")).toBeInViewport();
  });

  for (const sort of ["helpful", "newest", "highest", "lowest"] as const satisfies readonly ReviewSort[]) {
    test(`sort: ${sort}`, async ({ page }) => {
      const own = getReviews("ellis");
      await open(page, "/products/ellis");
      await page.locator("[data-review-sort]").selectOption(sort);
      expect(await ids(page)).toEqual(sortReviews(own, sort).slice(0, REVIEWS_PAGE_SIZE).map((r) => r.id));
      if (sort === "helpful") expect(page.url()).not.toContain("rsort");
      else expect(page.url()).toContain(`rsort=${sort}`);
    });
  }

  test("filters: rating from a bar and the select, fit, size; chips remove them; count and URL follow", async ({ page }) => {
    const own = getReviews("marlo");
    const expected = (filters: Partial<typeof NO_REVIEW_FILTERS>) =>
      sortReviews(filterReviews(own, { ...NO_REVIEW_FILTERS, ...filters }), "helpful").map((r) => r.id);
    await open(page, "/products/marlo");
    const count = page.locator("[data-review-count]");
    await expect(count).toHaveText(`Showing 5 of ${own.length} sample reviews`);

    await page.locator('[data-rating-bar="4"]').click();
    await expect(page.locator('[data-rating-bar="4"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-review-filter="rating"]')).toHaveValue("4");
    expect(await ids(page)).toEqual(expected({ rating: 4 }).slice(0, 5));
    await expect(count).toHaveText(`${expected({ rating: 4 }).length} of ${own.length} sample reviews match, showing ${Math.min(5, expected({ rating: 4 }).length)}`);
    expect(page.url()).toContain("rrating=4");
    await expect(page.locator('[data-review-chip="rating"]')).toHaveText(/4 stars/);

    // The same bar again turns the filter off.
    await page.locator('[data-rating-bar="4"]').click();
    await expect(page.locator("[data-review-chips]")).toHaveCount(0);

    await page.locator('[data-review-filter="rating"]').selectOption("5");
    expect(await ids(page)).toEqual(expected({ rating: 5 }).slice(0, 5));
    await page.locator('[data-review-filter="rating"]').selectOption("");

    await page.locator('[data-review-filter="fit"]').selectOption("runs-small");
    expect(await ids(page)).toEqual(expected({ fit: "runs-small" }).slice(0, 5));
    expect(page.url()).toContain("rfit=small");
    await page.locator('[data-review-filter="size"]').selectOption("43");
    expect(await ids(page)).toEqual(expected({ fit: "runs-small", size: "43" }).slice(0, 5));
    expect(page.url()).toContain("rsize=43");
    await expect(page.locator("[data-review-chip]")).toHaveCount(2);

    await page.locator('[data-review-chip="fit"]').click();
    await expect(page.locator("[data-review-chip]")).toHaveCount(1);
    expect(await ids(page)).toEqual(expected({ size: "43" }).slice(0, 5));
    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(page.locator("[data-review-chip]")).toHaveCount(0);
    await expect(count).toHaveText(`Showing 5 of ${own.length} sample reviews`);
    expect(page.url()).not.toMatch(/r(rating|fit|size)=/);
  });

  test("filtered URLs apply on load and keep other parameters; invalid values are dropped", async ({ page }) => {
    const own = getReviews("soren");
    await open(page, "/products/soren?colour=stone&rfit=large&rsort=newest&rrating=9");
    const expected = sortReviews(filterReviews(own, { ...NO_REVIEW_FILTERS, fit: "runs-large" }), "newest").slice(0, 5);
    expect(await ids(page)).toEqual(expected.map((r) => r.id));
    await expect(page.locator("[data-review-sort]")).toHaveValue("newest");
    expect(page.url()).toContain("colour=stone");
    expect(page.url()).not.toContain("rrating");
  });

  test("empty state: no match shows a message and Clear filters", async ({ page }) => {
    await open(page, "/products/ashby");
    await page.locator('[data-rating-bar="2"]').click();
    await expect(page.locator("[data-review-empty]")).toBeVisible();
    await expect(page.locator("[data-review-count]")).toHaveText("No sample reviews match these filters");
    await page.locator("[data-review-empty]").getByRole("button", { name: "Clear filters" }).click();
    await expect(page.locator("[data-review-list] article")).toHaveCount(REVIEWS_PAGE_SIZE);
  });

  test("show more adds 5 at a time, focuses the first new review, and goes when all are shown", async ({ page }) => {
    const own = getReviews("ashby");
    await open(page, "/products/ashby");
    await page.locator("[data-review-more]").click();
    await expect(page.locator("[data-review-list] article")).toHaveCount(Math.min(own.length, 10));
    await expect(page.locator("[data-review-list] article").nth(5)).toBeFocused();
    expect(await ids(page)).toEqual(sortReviews(own, "helpful").slice(0, 10).map((r) => r.id));
    await expect(page.locator("[data-review-count]")).toHaveText(`Showing ${Math.min(own.length, 10)} of ${own.length} sample reviews`);
    if (own.length <= 10) await expect(page.locator("[data-review-more]")).toHaveCount(0);
  });

  test("helpful adds one once per tab, in sessionStorage only", async ({ page, context }) => {
    const first = sortReviews(getReviews("ashby"), "helpful")[0];
    await open(page, "/products/ashby");
    const button = page.locator(`[data-review-id="${first.id}"] [data-helpful]`);
    await expect(button).toHaveText(`Helpful (${first.helpfulBase})`);
    await button.click();
    await expect(button).toHaveText(`Helpful (${first.helpfulBase + 1})`);
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await button.click();
    await expect(button).toHaveText(`Helpful (${first.helpfulBase + 1})`);
    await page.reload({ waitUntil: "networkidle" });
    await expect(button).toHaveText(`Helpful (${first.helpfulBase + 1})`);
    expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => /review|helpful/i.test(key)))).toEqual([]);
    // A new tab starts again from the sample count.
    const other = await context.newPage();
    await other.goto("/products/ashby", { waitUntil: "networkidle" });
    await expect(other.locator(`[data-review-id="${first.id}"] [data-helpful]`)).toHaveText(`Helpful (${first.helpfulBase})`);
  });

  test("form: validation, focus on the first error, a valid review shows with its tag; averages and data unchanged", async ({ page }) => {
    const own = getReviews("tobin");
    const summary = summarizeReviews(own);
    await open(page, "/products/tobin");
    const toggle = page.locator("[data-review-form-toggle]");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("[data-review-form-note]")).toContainText(
      "This is a concept store. Reviews you write here are not saved or published. Please do not enter real personal details.",
    );
    await expect(page.locator("[data-review-form-note]")).toContainText("does not change the average rating");
    // Only the product's sizes.
    const sizeOptions = await page.getByLabel("Size bought (EU)").locator("option").evaluateAll((els) => els.map((el) => (el as HTMLOptionElement).value).filter(Boolean));
    expect(sizeOptions).toEqual([...new Set(products.find((p) => p.handle === "tobin")!.variants.map((v) => v.size))]);

    await page.locator("[data-review-submit]").click();
    await expect(page.locator("[data-review-writer] [data-field-error]")).toHaveCount(6);
    await expect(page.getByRole("radio", { name: "1 star" })).toBeFocused();

    // Keyboard: arrows move along the stars.
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "4 stars" })).toBeChecked();
    await expect(page.locator("[data-review-writer] [data-field-error]")).toHaveCount(5);
    await page.locator("[data-review-submit]").click();
    await expect(page.getByRole("radio", { name: "Runs small" })).toBeFocused();

    await page.getByRole("radio", { name: "True to size" }).check({ force: true });
    await page.getByLabel("Size bought (EU)").selectOption("44");
    await page.getByLabel("Title").fill("Easy to wear");
    await page.getByLabel("Review", { exact: true }).fill("Short");
    await page.getByLabel("First name").fill("Sam");
    await page.locator("[data-review-submit]").click();
    await expect(page.getByLabel("Review", { exact: true })).toBeFocused();
    await expect(page.locator("[data-review-writer] [data-field-error]")).toHaveText(["Error: Write at least 20 characters."]);
    await page.getByLabel("Review", { exact: true }).fill("Comfortable cork footbed, true to size for me.");
    await page.locator("[data-review-submit]").click();

    await expect(page.locator("[data-review-done]")).toBeFocused();
    await expect(page.locator("[data-review-done]")).toContainText("not sent or saved anywhere");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    const mine = page.locator("[data-own-reviews] article");
    await expect(mine).toHaveCount(1);
    await expect(mine).toContainText("Your sample review");
    await expect(mine).toContainText("Easy to wear");
    await expect(mine).toContainText("Fit: true to size");
    // The averages and the sample list do not change.
    await expect(page.locator("[data-average]")).toHaveText(formatAverage(summary.average));
    await expect(section(page).getByText(`Based on ${own.length} sample reviews`)).toBeVisible();
    await expect(page.locator('[data-rating-bar="4"]')).toContainText(String(summary.distribution.find((r) => r.rating === 4)!.count));
    await expect(page.locator("[data-review-count]")).toHaveText(`Showing 5 of ${own.length} sample reviews`);
    // Nothing in localStorage; the review is in this tab's sessionStorage only.
    const local = await page.evaluate(() => JSON.stringify({ ...localStorage }));
    expect(local).not.toContain("Easy to wear");
    expect(await page.evaluate(() => sessionStorage.getItem("halden:own-reviews"))).toContain("Easy to wear");
  });
});

test.describe("reviews, honesty across the site", () => {
  const pages = ["/", "/collections/all", "/collections/court", "/collections/loafer", "/collections/cork", "/cart", "/checkout", "/about", "/size-guide", ...products.map((p) => `/products/${p.handle}`)];

  test("no JSON-LD, no Review or AggregateRating markup and no 'Verified' text on any page", async ({ request }) => {
    for (const path of pages) {
      const html = await (await request.get(path)).text();
      expect(html, path).not.toContain("application/ld+json");
      expect(html, path).not.toMatch(/AggregateRating|schema\.org|itemprop=|itemtype=/i);
      expect(html, path).not.toMatch(/verified/i);
    }
  });

  test("every reviews section carries the sample label next to its heading", async ({ request }) => {
    for (const product of products) {
      const html = await (await request.get(`/products/${product.handle}`)).text();
      const heading = html.indexOf('id="reviews-heading"');
      const label = html.indexOf(LABEL, heading);
      expect(heading, product.handle).toBeGreaterThan(0);
      expect(label - heading, product.handle).toBeGreaterThan(0);
      expect(label - heading, product.handle).toBeLessThan(400);
    }
  });
});

test.describe("reviews, accessibility and layout", () => {
  for (const width of [390, 1440]) {
    test(`axe finds 0 violations at ${width} with the section, the form open and filters active`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, "/products/ashby");
      await toReviews(page);
      expect(await axe(page)).toEqual([]);
      await page.locator("[data-review-form-toggle]").click();
      await page.locator("[data-review-submit]").click();
      await page.locator('[data-review-filter="fit"]').selectOption("true-to-size");
      await page.locator('[data-review-filter="size"]').selectOption("42");
      await waitForAnimations(page);
      expect(await axe(page)).toEqual([]);
    });
  }

  for (const width of widths) {
    test(`no horizontal overflow at ${width} with the form open and filters active`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, "/products/ashby");
      await toReviews(page);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      await page.locator("[data-review-form-toggle]").click();
      await page.locator("[data-review-submit]").click();
      await page.locator('[data-rating-bar="5"]').click();
      await page.locator('[data-review-filter="fit"]').selectOption("true-to-size");
      await waitForAnimations(page);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }

  for (const size of clsSizes) {
    const limit = clsLimit(size.width);
    test(`layout shift ${limit.exact ? "is 0" : `is under ${limit.max}`} at ${size.width} when sorting, filtering, showing more and opening the form`, async ({ page }) => {
      await page.setViewportSize(size);
      await open(page, "/products/ashby");
      await page.evaluate(() => document.fonts.ready);
      await toReviews(page);
      await startCls(page);
      // Real key presses and clicks, as a visitor would.
      await page.locator("[data-review-sort]").focus();
      await page.keyboard.press("ArrowDown");
      await waitForAnimations(page);
      await page.locator('[data-review-filter="fit"]').focus();
      await page.keyboard.press("ArrowDown");
      await waitForAnimations(page);
      await page.locator('[data-review-chip="fit"]').click();
      await waitForAnimations(page);
      await page.locator('[data-rating-bar="5"]').click();
      await waitForAnimations(page);
      await page.locator('[data-rating-bar="5"]').click();
      await waitForAnimations(page);
      await page.locator("[data-review-more]").click();
      await waitForAnimations(page);
      await page.locator("[data-review-form-toggle]").click();
      await waitForAnimations(page);
      await nextFrames(page);
      const cls = await readCls(page);
      if (limit.exact) expect(cls, await readShifts(page)).toBe(0);
      else expect(cls, await readShifts(page)).toBeLessThan(limit.max);
    });
  }
});

test.describe("reviews, reduced motion", () => {
  test.use({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });

  test("everything in the section is visible at once and nothing moves", async ({ page }) => {
    await open(page, "/products/ashby");
    await expect(page.locator("[data-review-summary]")).toHaveAttribute("data-play", "done");
    await expect(page.locator("[data-review-list]")).toHaveAttribute("data-play", "done");
    await page.locator("[data-review-list]").scrollIntoViewIfNeeded();
    await nextFrames(page);
    const hidden = await page
      .locator("[data-reviews-section] article, [data-bar-fill], [data-fit-meter-marker]")
      .evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity !== "1").length);
    expect(hidden).toBe(0);
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
    await expect(page.locator("[data-average]")).toHaveText(formatAverage(ratingSummary(getReviews("ashby")).average));
    await page.locator("[data-review-sort]").selectOption("newest");
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
  });
});

test.describe("reviews, JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  test("the label, summary and first page of reviews are in the HTML; controls that need script are hidden", async ({ page }) => {
    const own = getReviews("quay");
    await page.goto("/products/quay");
    await expect(section(page).locator("[data-sample-label]")).toBeVisible();
    await expect(page.locator("[data-average]")).toHaveText(formatAverage(ratingSummary(own).average));
    const cards = page.locator("[data-review-list] article");
    await expect(cards).toHaveCount(REVIEWS_PAGE_SIZE);
    for (const card of await cards.all()) {
      await expect(card).toBeVisible();
      expect(await card.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    }
    expect(await ids(page)).toEqual(sortReviews(own, "helpful").slice(0, 5).map((r) => r.id));
    await expect(page.locator("[data-review-toolbar]")).toBeHidden();
    await expect(page.locator("[data-review-more]")).toBeHidden();
    await expect(page.locator("[data-review-writer]")).toBeHidden();
  });
});
