/**
 * Page metadata with the matching canonical, Open Graph and Twitter tags
 * (Phase 8a), so a page writes its title and description once. Next merges
 * metadata shallowly: a page that sets its own openGraph or twitter replaces
 * everything inherited, the root share image included. So the image
 * (src/app/opengraph-image.jpg, npm run generate:brand) is named here for
 * every page. The noindex stays in the root metadata and in next.config.ts.
 */
import type { Metadata } from "next";
import { SITE_URL } from "./site-url";

const BRAND = "Halden";

/** Same alt text as src/app/opengraph-image.alt.txt (checked in tests/e2e/shell.spec.ts). */
const SHARE_IMAGE = {
  url: `${SITE_URL}/opengraph-image.jpg`,
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "The Ashby court shoe in stone suede in front of the word HALDEN. Soft suede, made to wear in. Concept store by Ecom Elevate.",
};

interface PageMetadata {
  /** Without the brand: "Bag" becomes "Bag | Halden". */
  title: string;
  description: string;
  /** Sets the canonical link and og:url. Left out only on the 404, which has no address of its own. */
  path?: string;
  /** The title already names the brand (home page). */
  fullTitle?: boolean;
}

export function pageMetadata({ title, description, path, fullTitle = false }: PageMetadata): Metadata {
  const full = fullTitle ? title : `${title} | ${BRAND}`;
  const url = path === undefined ? undefined : new URL(path, SITE_URL).href;
  return {
    title: full,
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: { type: "website", siteName: BRAND, locale: "en_US", url, title: full, description, images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title: full, description, images: [SHARE_IMAGE] },
  };
}
