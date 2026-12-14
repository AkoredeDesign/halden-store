import { expect, test } from "@playwright/test";
import { products } from "../../src/data/products";
import { REVIEWS_SAMPLE_DATE, REVIEWS_SPAN_DAYS, reviews } from "../../src/data/reviews";
import { ratingSummary, summarizeReviews } from "../../src/lib/reviews";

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
