// npm run verify:prod -- [--url <base>] [path[=Key text] ...]
// The base is --url, else the BASE_URL environment variable, else the
// vercel.app address (FALLBACK_URL in src/lib/site-url.ts).
// After a merge: command-line checks against the deployed site, then ONE axe
// and overflow run on / and the pages given (the pages the phase changed).
//   status 200 and optional key text on / and each page; noindex header and
//   robots meta on each; robots.txt with no Disallow; /dev/tokens and
//   /dev/fonts 404; every same-origin link on those pages returns 200; the
//   title ("Page | Halden", except on /), the concept notice in the server
//   HTML and no JSON-LD on each; an unknown route, product handle and
//   collection handle each return a real 404 with the branded page.
// The browser part also runs tests/verify/interactions.spec.ts at 390 for the
// pages given that it knows (size guide, contact, FAQ) and the phone menu.
// Retries only network or DNS failures, and says so. Not the full suite.
import { spawnSync } from "node:child_process";
import { FALLBACK_URL } from "../src/lib/site-url.ts";

const CONCEPT_NOTICE = "Concept store by Ecom Elevate. No real orders.";
const args = process.argv.slice(2);
const urlIndex = args.indexOf("--url");
const base = (urlIndex >= 0 ? args[urlIndex + 1] : process.env.BASE_URL || FALLBACK_URL).replace(/\/$/, "");
const targets = [{ path: "/", text: null }];
for (const arg of args.filter((a, i) => !a.startsWith("--") && (urlIndex < 0 || i !== urlIndex + 1))) {
  const [path, text] = arg.split("=");
  if (path !== "/") targets.push({ path, text: text ?? null });
  else targets[0].text = text ?? null;
}

const rows = [];
const row = (item, pass, detail = "") => rows.push({ item, pass, detail });
const retried = [];

async function get(path) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const res = await fetch(base + path, { redirect: "manual" });
      return { status: res.status, headers: res.headers, text: await res.text() };
    } catch (error) {
      if (attempt >= 3) throw error;
      retried.push(`${path} (${error.cause?.code ?? error.message})`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

for (const target of targets) {
  const r = await get(target.path);
  const textOk = target.text === null || r.text.includes(target.text);
  row(`${target.path} 200${target.text ? ` with "${target.text}"` : ""}`, r.status === 200 && textOk, `status ${r.status}`);
  const header = r.headers.get("x-robots-tag") ?? "";
  const meta = /<meta name="robots" content="([^"]*)"/.exec(r.text)?.[1] ?? "";
  row(`${target.path} noindex header and robots meta`, /noindex/.test(header) && /noindex/.test(meta), `"${header}" / "${meta}"`);
  const hrefs = [...new Set([...r.text.matchAll(/<a[^>]+href="([^"#][^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, "&")))];
  const broken = [];
  let checked = 0;
  for (const href of hrefs) {
    const url = new URL(href, base + target.path);
    if (url.origin !== new URL(base).origin) continue;
    checked += 1;
    const res = await get(url.pathname + url.search);
    if (res.status !== 200) broken.push(`${href} ${res.status}`);
  }
  const title = /<title>([^<]*)<\/title>/.exec(r.text)?.[1] ?? "";
  row(`${target.path} title`, target.path === "/" ? /Halden/.test(title) : / \| Halden$/.test(title), `"${title}"`);
  row(`${target.path} concept notice in server HTML`, r.text.includes(CONCEPT_NOTICE));
  row(`${target.path} no JSON-LD`, !/application\/ld\+json/.test(r.text));
  row(`links on ${target.path} return 200`, broken.length === 0, `${checked} checked${broken.length ? `; ${broken.join(", ")}` : ""}`);
}

for (const path of ["/no-such-page", "/products/halden", "/collections/boots"]) {
  const r = await get(path);
  const branded = r.text.includes("Page not found | Halden") && r.text.includes("data-not-found-art");
  row(`${path} real 404 with the branded page`, r.status === 404 && branded, `status ${r.status}`);
}

const robots = await get("/robots.txt");
row("robots.txt 200, no Disallow", robots.status === 200 && !/disallow/i.test(robots.text));
for (const path of ["/dev/tokens", "/dev/fonts"]) {
  const r = await get(path);
  row(`${path} 404`, r.status === 404, String(r.status));
}

for (const r of rows) console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.item}${r.detail ? `  (${r.detail})` : ""}`);
if (retried.length) console.log(`Retried after network or DNS failures: ${retried.join(", ")}`);

const browser = spawnSync("npx", ["playwright", "test", "-c", "playwright.verify.config.ts"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, VERIFY_URL: base, VERIFY_PAGES: targets.map((t) => t.path).join(",") },
});
process.exit(rows.every((r) => r.pass) && browser.status === 0 ? 0 : 1);
