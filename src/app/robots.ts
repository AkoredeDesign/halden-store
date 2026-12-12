import type { MetadataRoute } from "next";

/**
 * robots.txt allows everything on purpose: crawlers must be able to fetch the
 * pages to read the noindex (meta tag and X-Robots-Tag header). No sitemap.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
  };
}
