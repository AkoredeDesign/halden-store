// npm run measure:cls -- [path ...] [--runs=N] [--sizes=320x640,390x844]
// Layout shift under Slow 4G (562.5 ms RTT, 1.44 Mbit/s down, 675 kbit/s up),
// cache disabled, load plus a full scroll, 3 runs at 320x640, 390x844 and
// 1440x900, on the existing production build. Run ONLY when a change touches
// fonts, the hero, the header or layout components (CLAUDE.md, Fast workflow).
// A run that is not 0 prints its shifts: time, scroll position and each
// source's element with its previous and current rect (Phase 7b step 7).
import { chromium } from "@playwright/test";
import { startProdServer } from "./lib/prod-server.mjs";

const paths = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const RUNS = Number(option("runs") ?? 3);
const SIZES = option("sizes")
  ? option("sizes").split(",").map((size) => size.split("x").map(Number))
  : [
      [320, 640],
      [390, 844],
      [1440, 900],
    ];

const server = await startProdServer(3213);
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const path of paths.length ? paths : ["/"]) {
    for (const [width, height] of SIZES) {
      const values = [];
      for (let run = 0; run < RUNS; run += 1) {
        const context = await browser.newContext({ viewport: { width, height } });
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        await cdp.send("Network.enable");
        await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
        await cdp.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 562.5,
          downloadThroughput: (1.44 * 1024 * 1024) / 8,
          uploadThroughput: (675 * 1024) / 8,
        });
        await page.addInitScript(() => {
          window.__cls = 0;
          window.__shifts = [];
          const rect = (r) => `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
          const name = (node) =>
            node instanceof Element ? `${node.tagName.toLowerCase()}.${String(node.className).split(" ")[0]}` : (node?.nodeName ?? "?");
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (entry.hadRecentInput) continue;
              window.__cls += entry.value;
              const sources = entry.sources.map((s) => `${name(s.node)} ${rect(s.previousRect)} -> ${rect(s.currentRect)}`);
              window.__shifts.push(`${entry.value.toFixed(5)} at ${Math.round(entry.startTime)} ms, scrollY ${Math.round(scrollY)}: ${sources.join("; ")}`);
            }
          }).observe({ type: "layout-shift", buffered: true });
        });
        await page.goto(server.url + path, { waitUntil: "load", timeout: 120_000 });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(2500);
        const { h, total } = await page.evaluate(() => ({ h: innerHeight, total: document.documentElement.scrollHeight }));
        for (let y = 0; y <= total; y += Math.round(h / 2)) {
          await page.evaluate((top) => scrollTo(0, top), y);
          await page.waitForTimeout(150);
        }
        await page.waitForTimeout(1000);
        const { cls, shifts } = await page.evaluate(() => ({ cls: window.__cls, shifts: window.__shifts }));
        values.push(cls);
        if (cls > 0) for (const shift of shifts) console.log(`  ${path} ${width}x${height} run ${run + 1}: ${shift}`);
        await context.close();
      }
      console.log(`${path} ${width}x${height}: ${values.map((v) => (v === 0 ? "0" : v.toPrecision(3))).join(", ")}`);
    }
  }
} finally {
  await browser.close();
  server.stop();
}
