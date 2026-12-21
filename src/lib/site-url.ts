/**
 * The site's public address, in one place (Phase 8a). metadataBase, canonical
 * links, og:url and the share image URL all read SITE_URL; nothing else may
 * hard-code the domain. Set the SITE_URL environment variable at build time to
 * override it. No imports here, so plain Node scripts can load it too.
 */
const DEFAULT_SITE_URL = "https://halden.ecomelevatehq.com";

/** No trailing slash. */
export const SITE_URL = (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");

/** The Vercel address. It keeps working, with no redirect; check it with BASE_URL (verify:prod defaults to SITE_URL). */
export const FALLBACK_URL = "https://halden-store-phi.vercel.app";
