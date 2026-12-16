/**
 * Ecom Elevate's social accounts (Phase 7b). These belong to Ecom Elevate, the
 * studio that built this concept store; Halden is invented and has no
 * accounts. Shown as icon links in the footer and named once in the About
 * page's closing note. Every link opens in a new tab.
 */

export type SocialNetwork = "instagram" | "tiktok" | "x" | "youtube";

export interface SocialLink {
  network: SocialNetwork;
  /** Visible name of the network. */
  name: string;
  href: string;
  /** Accessible name: says whose account it is and that a new tab opens. */
  label: string;
}

/** The owner of every account below. */
export const SOCIAL_OWNER = "Ecom Elevate";

function link(network: SocialNetwork, name: string, href: string): SocialLink {
  return { network, name, href, label: `${SOCIAL_OWNER} on ${name} (opens in a new tab)` };
}

export const socialLinks: readonly SocialLink[] = [
  link("instagram", "Instagram", "https://www.instagram.com/ecomelevatehq"),
  link("tiktok", "TikTok", "https://www.tiktok.com/@ecomelevate_hq"),
  link("x", "X", "https://x.com/ecom_elevate_"),
  link("youtube", "YouTube", "https://youtube.com/@ecom_elevate"),
];
