/**
 * Page metadata with the matching Open Graph and Twitter tags (Phase 8a), so a
 * page writes its title and description once. The share image is
 * src/app/opengraph-image.jpg (npm run generate:brand): Next adds it to every
 * page. The noindex stays in the root metadata and in next.config.ts.
 */
import type { Metadata } from "next";

/** Public address, for absolute share links. The whole site is noindex. */
export const SITE_URL = "https://halden-store-phi.vercel.app";

const BRAND = "Halden";

interface PageMetadata {
  /** Without the brand: "Bag" becomes "Bag | Halden". */
  title: string;
  description: string;
  path: string;
  /** The title already names the brand (home page). */
  fullTitle?: boolean;
}

export function pageMetadata({ title, description, path, fullTitle = false }: PageMetadata): Metadata {
  const full = fullTitle ? title : `${title} | ${BRAND}`;
  return {
    title: full,
    description,
    openGraph: { type: "website", siteName: BRAND, locale: "en_US", url: path, title: full, description },
    twitter: { card: "summary_large_image", title: full, description },
  };
}
