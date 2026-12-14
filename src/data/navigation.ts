/** Site navigation. Every link points at a real page (checked by tests/e2e/pages.spec.ts). */
export interface NavLink {
  label: string;
  href: string;
}

export const primaryNav: readonly NavLink[] = [
  { label: "Shop all", href: "/collections/all" },
  { label: "Court", href: "/collections/court" },
  { label: "Loafer", href: "/collections/loafer" },
  { label: "Cork", href: "/collections/cork" },
  { label: "About", href: "/about" },
];

export const bagHref = "/cart";

export const footerNav: readonly { title: string; links: readonly NavLink[] }[] = [
  {
    title: "Shop",
    links: [
      { label: "Shop all", href: "/collections/all" },
      { label: "Court", href: "/collections/court" },
      { label: "Loafer", href: "/collections/loafer" },
      { label: "Cork", href: "/collections/cork" },
      { label: "Bag", href: "/cart" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Size guide", href: "/size-guide" },
      { label: "Fit notes", href: "/size-guide#fit-notes" },
      { label: "Shipping and returns", href: "/shipping-returns" },
      { label: "Care", href: "/care" },
      { label: "FAQ", href: "/faq" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];

/** True when a nav link points at the current page (or a page under it). */
export function isCurrent(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
