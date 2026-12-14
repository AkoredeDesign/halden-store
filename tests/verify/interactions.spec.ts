import { expect, test } from "@playwright/test";

// Post-merge browser checks on production at 390 (scripts/verify-production.mjs).
// Each runs only when its page is in VERIFY_PAGES. Nothing is stored or sent.
const pages = (process.env.VERIFY_PAGES ?? "/").split(",");
const has = (path: string) => pages.includes(path);

test.use({ viewport: { width: 390, height: 844 } });

test("phone menu links return 200", async ({ page, request }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const hrefs = await page
    .getByRole("dialog", { name: "Menu" })
    .locator("a[href^='/']")
    .evaluateAll((els) => [...new Set(els.map((el) => el.getAttribute("href")!.split("#")[0]))]);
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect((await request.get(href)).status(), href).toBe(200);
});

test("size calculator: a normal and an out-of-range value", async ({ page }) => {
  test.skip(!has("/size-guide"));
  await page.goto("/size-guide", { waitUntil: "networkidle" });
  const calculator = page.locator("[data-size-calculator]");
  const input = calculator.locator("[data-foot-length]");
  const result = calculator.locator("[data-size-result]");
  await input.fill("26.5");
  await input.press("Enter");
  await expect(result).toContainText("we suggest EU 42");
  await expect(input).not.toHaveAttribute("aria-invalid");
  await input.fill("31");
  await input.press("Enter");
  await expect(result).toContainText("longer than our largest size");
  await expect(input).toHaveAttribute("aria-invalid", "true");
});

test("contact form: invalid then valid submit, nothing stored or sent", async ({ page }) => {
  test.skip(!has("/contact"));
  await page.goto("/contact", { waitUntil: "networkidle" });
  const storage = () => page.evaluate(() => ({ local: { ...localStorage }, session: { ...sessionStorage } }));
  const before = await storage();
  const sent: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET" || !r.url().startsWith(new URL(page.url()).origin)) sent.push(`${r.method()} ${r.url()}`);
  });
  const form = page.locator("[data-contact-form]");
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(form.locator("[data-field-error]")).toHaveCount(4);
  await expect(form.getByLabel("Name")).toBeFocused();
  await form.getByLabel("Name").fill("Sam");
  await form.getByLabel("Email").fill("sam@example.com");
  await form.getByLabel("Topic").selectOption("Suede care");
  await form.getByLabel("Message").fill("How often should I brush suede?");
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator("[data-contact-done]").getByRole("heading", { name: "Thank you, Sam" })).toBeFocused();
  expect(await storage()).toEqual(before);
  expect(sent).toEqual([]);
});

test("FAQ: one question opens and closes by keyboard", async ({ page }) => {
  test.skip(!has("/faq"));
  await page.goto("/faq", { waitUntil: "networkidle" });
  const first = page.locator("[data-faq] button[aria-expanded]").first();
  await first.focus();
  await expect(first).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Enter");
  await expect(first).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Space");
  await expect(first).toHaveAttribute("aria-expanded", "false");
});
