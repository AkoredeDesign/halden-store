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
    images: {
      // AVIF first, WebP for browsers without it (Phase 8a).
      formats: ["image/avif", "image/webp"],
      // Next's defaults plus 1440: a 3x phone needs about 1250 px for the hero
      // and went straight from 1200 to 1920.
      deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920, 2048, 3840],
    },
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
