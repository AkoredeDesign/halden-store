// npm run measure:bundle -- [path ...]
// First Load JS per page: the JS files the page's HTML references, gzip as
// served by `next start`. Run ONLY when a dependency or a large component is
// added (CLAUDE.md, Fast workflow).
import { get } from "node:http";
import { startProdServer } from "./lib/prod-server.mjs";

const paths = process.argv.slice(2).filter((a) => !a.startsWith("--"));

function gzipBytes(url) {
  return new Promise((resolve, reject) => {
    get(url, { headers: { "accept-encoding": "gzip" } }, (res) => {
      let gzip = 0;
      res.on("data", (chunk) => (gzip += chunk.length));
      res.on("end", () => resolve(gzip));
    }).on("error", reject);
  });
}

const server = await startProdServer(3214);
try {
  for (const path of paths.length ? paths : ["/"]) {
    const html = await (await fetch(server.url + path)).text();
    const scripts = [...new Set([...html.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map((m) => m[1]))];
    let gzip = 0;
    let raw = 0;
    for (const src of scripts) {
      gzip += await gzipBytes(server.url + src);
      raw += (await (await fetch(server.url + src)).arrayBuffer()).byteLength;
    }
    console.log(`${path}: ${(gzip / 1000).toFixed(1)} kB gzip (${(raw / 1000).toFixed(1)} kB raw, ${scripts.length} files)`);
  }
} finally {
  server.stop();
}
