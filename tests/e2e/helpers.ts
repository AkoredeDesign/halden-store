import type { ConsoleMessage, Page, TestInfo } from "@playwright/test";

export const widths = [320, 390, 768, 1440] as const;

export function mode(testInfo: TestInfo): "dev" | "start" {
  return testInfo.config.metadata.mode === "dev" ? "dev" : "start";
}

/** Collects console errors and uncaught page errors. */
export function watchConsole(page: Page, expectedStatus = 200) {
  const errors: string[] = [];
  page.on("console", (message: ConsoleMessage) => {
    if (message.type() !== "error") return;
    // The 404 page's own document response is logged by Chrome as a failed resource.
    if (expectedStatus === 404 && message.text().includes("status of 404")) return;
    errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

/** Waits until the hero load sequence has finished (or was skipped under reduced motion). */
export async function waitForHero(page: Page) {
  await page.waitForSelector("[data-hero-ready]", { state: "attached" });
}

/** Resolves after two animation frames (scroll handlers and observers have run). */
export function nextFrames(page: Page) {
  return page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
}

/**
 * Waits until no finite CSS animation or transition is running (ambient loops
 * such as the marquee are infinite and ignored). Times out quietly.
 */
export async function waitForAnimations(page: Page, timeout = 3000) {
  await page
    .waitForFunction(
      () =>
        document
          .getAnimations()
          .every((a) => a.playState !== "running" || a.effect?.getComputedTiming().endTime === Infinity),
      undefined,
      { timeout },
    )
    .catch(() => undefined);
}

/**
 * Waits until every once-only reveal target has played (data-motion-done) and
 * CSS transitions have ended. Times out quietly (pages with no targets, or
 * targets that stay below the fold).
 */
export async function waitForReveals(page: Page, timeout = 4000) {
  await page
    .waitForFunction(() => !document.querySelector("[data-motion-reveal]:not([data-motion-done])"), undefined, { timeout })
    .catch(() => undefined);
  await waitForAnimations(page);
}

/**
 * Scrolls through the whole page in steps so every once-only reveal fires,
 * calling `atEachStep` after each step, waits for the reveals to finish,
 * then returns to the top. Condition waits, no fixed sleeps.
 */
export async function scrollThrough(page: Page, atEachStep?: () => Promise<void>) {
  const { height, total } = await page.evaluate(() => ({
    height: window.innerHeight,
    total: document.documentElement.scrollHeight,
  }));
  for (let y = 0; y <= total; y += Math.round(height / 2)) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await nextFrames(page);
    if (atEachStep) await atEachStep();
  }
  await waitForReveals(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await nextFrames(page);
  await waitForAnimations(page);
}

/** Horizontal overflow of the document, in px (0 means none). */
export function horizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

/** Starts summing layout shifts (excluding those after input). Read with readCls. */
export async function startCls(page: Page) {
  await page.evaluate(() => {
    type Source = { node?: Node | null; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly };
    const w = window as unknown as { __cls: number; __shifts: string[] };
    w.__cls = 0;
    w.__shifts = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources: Source[] })[]) {
        if (entry.hadRecentInput) continue;
        w.__cls += entry.value;
        const describe = (s: Source) =>
          `${s.node instanceof Element ? `${s.node.tagName.toLowerCase()}.${s.node.className}` : (s.node?.nodeName ?? "removed node, see traceShifts")} y ${Math.round(s.previousRect.y)}->${Math.round(s.currentRect.y)} h ${Math.round(s.previousRect.height)}->${Math.round(s.currentRect.height)}`;
        w.__shifts.push(`${entry.value.toFixed(5)} at ${Math.round(entry.startTime)} ms: ${entry.sources.map(describe).join("; ")}`);
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
}

/**
 * Records every layout shift from the first byte, describing each source
 * while it is still in the page: parent, tag, data attributes, first class,
 * text. startCls reads buffered entries after load, when a server fallback
 * React has replaced is gone (its source node is null). Call before
 * page.goto; readShifts appends this record to the failure message.
 */
export async function traceShifts(page: Page) {
  await page.addInitScript(() => {
    type Source = { node?: Node | null; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly };
    const w = window as unknown as { __shiftTrace: string[] };
    const label = (e: Element) => {
      const data = [...e.attributes].filter((a) => a.name.startsWith("data-")).map((a) => `[${a.name}]`).join("");
      const cls = typeof e.className === "string" && e.className ? `.${e.className.split(" ")[0]}` : "";
      return `${e.tagName.toLowerCase()}${data}${cls}`;
    };
    const describe = (s: Source) => {
      const n = s.node;
      const name =
        n instanceof Element
          ? `${n.parentElement ? `${label(n.parentElement)} > ` : ""}${label(n)} "${(n.textContent ?? "").trim().slice(0, 48)}"`
          : (n?.nodeName ?? "removed node");
      const r = Math.round;
      return `${name} y ${r(s.previousRect.y)}->${r(s.currentRect.y)} h ${r(s.previousRect.height)}->${r(s.currentRect.height)}`;
    };
    w.__shiftTrace = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources: Source[] })[])
        w.__shiftTrace.push(
          `${entry.value.toFixed(5)} at ${Math.round(entry.startTime)} ms${entry.hadRecentInput ? " (after input)" : ""}: ${entry.sources.map(describe).join("; ")}`,
        );
    }).observe({ type: "layout-shift", buffered: true });
  });
}

/** The shifts counted by startCls, with their sources (for failure messages), plus the traceShifts record if there is one. */
export function readShifts(page: Page) {
  return page.evaluate(() => {
    const w = window as unknown as { __shifts: string[]; __shiftTrace?: string[] };
    const trace = w.__shiftTrace?.length ? `\nTraced from the first byte:\n${w.__shiftTrace.join("\n")}` : "";
    return w.__shifts.join("\n") + trace;
  });
}

export function readCls(page: Page) {
  return page.evaluate(() => (window as unknown as { __cls: number }).__cls);
}

/**
 * Layout shift budget per viewport width (Phase 2 font decision, BUILD-PLAN.md):
 * fonts use display "swap", which costs a tiny shift on desktop only as the
 * nav and headings take the web font. Phones (390 and 320) must stay exactly 0;
 * 1440 must stay under 0.001.
 */
export function clsLimit(width: number): { max: number; exact: boolean } {
  return width >= 1024 ? { max: 0.001, exact: false } : { max: 0, exact: true };
}

/** Sizes the CLS checks run at. */
export const clsSizes = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
] as const;
