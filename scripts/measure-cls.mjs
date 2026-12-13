// npm run measure:cls -- [path ...]
// Layout shift under Slow 4G (562.5 ms RTT, 1.44 Mbit/s down, 675 kbit/s up),
// cache disabled, load plus a full scroll, 3 runs at 320x640, 390x844 and
// 1440x900, on the existing production build. Run ONLY when a change touches
// fonts, the hero, the header or layout components (CLAUDE.md, Fast workflow).
import { chromium } from "@playwright/test";
import { startProdServer } from "./lib/prod-server.mjs";

const paths = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const RUNS = 3;
const SIZES = [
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
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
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
        values.push(await page.evaluate(() => window.__cls));
        await context.close();
      }
      console.log(`${path} ${width}x${height}: ${values.map((v) => (v === 0 ? "0" : v.toPrecision(3))).join(", ")}`);
    }
  }
} finally {
  await browser.close();
  server.stop();
}
