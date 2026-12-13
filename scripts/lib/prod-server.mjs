// Starts `next start` on the existing production build and stops it (whole
// process tree, Windows included). Used by the measurement scripts so no
// server is ever left running.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

export async function startProdServer(port) {
  if (!existsSync(".next/BUILD_ID")) throw new Error("No production build found. Run `npm run build` first.");
  const child = spawn("npx", ["next", "start", "-p", String(port)], {
    stdio: "ignore",
    shell: process.platform === "win32",
  });
  const url = `http://localhost:${port}`;
  const stop = () => {
    if (child.exitCode !== null) return;
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else child.kill("SIGTERM");
  };
  for (let i = 0; i < 120; i += 1) {
    try {
      const res = await fetch(`${url}/`);
      if (res.ok) return { url, stop };
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  stop();
  throw new Error(`next start did not answer on ${url}`);
}
