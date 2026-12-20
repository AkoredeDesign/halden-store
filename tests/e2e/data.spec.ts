import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { products } from "../../src/data/products";
import { euSizes } from "../../src/data/sizes";

/**
 * Sample stock rules (src/data/products.ts, PLACEHOLDERS.md). Data only: no
 * page is opened.
 */
test.describe("sample stock", () => {
  const variants = products.flatMap((product) => product.variants.map((variant) => ({ product, variant })));
  const soldOut = variants.filter(({ variant }) => !variant.availableForSale);

  test("about one variant in eight is sold out", () => {
    expect(variants).toHaveLength(126);
    expect(soldOut).toHaveLength(16);
    const share = soldOut.length / variants.length;
    expect(share).toBeGreaterThan(0.1);
    expect(share).toBeLessThan(0.15);
  });

  test("sold-out variants are spread across colours and sizes", () => {
    expect(new Set(soldOut.map(({ variant }) => variant.colour)).size).toBe(3);
    expect(new Set(soldOut.map(({ variant }) => variant.size)).size).toBeGreaterThanOrEqual(6);
    expect(new Set(soldOut.map(({ product }) => product.handle)).size).toBe(products.length);
  });

  test("every colour of every product keeps at least 5 sizes for sale; no product is sold out", () => {
    for (const product of products) {
      for (const colour of product.colours) {
        const forSale = product.variants.filter((v) => v.colour === colour.handle && v.availableForSale);
        expect(forSale.length, `${product.handle} ${colour.handle}`).toBeGreaterThanOrEqual(5);
      }
      expect(product.variants.some((v) => v.availableForSale), product.handle).toBe(true);
      expect(product.variants).toHaveLength(product.colours.length * euSizes.length);
    }
  });

  test("at least one product has a size sold out in only one of its colours", () => {
    const partly = products.filter((product) =>
      euSizes.some((size) => {
        const inSize = product.variants.filter((v) => v.size === size);
        const out = inSize.filter((v) => !v.availableForSale).length;
        return out === 1 && inSize.length > 1;
      }),
    );
    expect(partly.length).toBeGreaterThan(0);
  });
});

test("every colourway has its own colour-dot token", () => {
  const css = readFileSync("src/styles/tokens.css", "utf8");
  for (const product of products) {
    for (const colour of product.colours) expect(css).toContain(`--color-swatch-${product.handle}-${colour.handle}:`);
  }
});
