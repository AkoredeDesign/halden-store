import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function config(phase: string): NextConfig {
  const isDevServer = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    cacheComponents: true,
    partialPrefetching: true,
    // Development-only pages are named page.dev.tsx. They exist only under
    // `next dev`, so /dev/* is a real 404 in production and their code (and
    // the comparison fonts on /dev/fonts) never ships.
    pageExtensions: isDevServer ? ["dev.tsx", "tsx", "ts"] : ["tsx", "ts"],
    poweredByHeader: false,
    async headers() {
      return [
        {
          // Concept store: noindex everywhere (also set in the root metadata).
          source: "/:path*",
          headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
        },
      ];
    },
  };
}
