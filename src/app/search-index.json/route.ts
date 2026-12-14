/**
 * The search overlay's product index as JSON (Phase 6b). It reads only the
 * product data, so with Cache Components it is prerendered at build time and
 * served as a static file. The overlay fetches it on first need
 * (src/lib/search-data.ts) instead of every page carrying it in its HTML.
 * The /search page builds its own results on the server.
 */
import { buildSearchIndex } from "@/lib/search-index";

export function GET() {
  return Response.json(buildSearchIndex());
}
