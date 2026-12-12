/** Site navigation. The About page is a temporary route until its phase (BUILD-PLAN.md). */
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
    ],
  },
  {
    title: "Company",
    links: [{ label: "About", href: "/about" }],
  },
];

/** True when a nav link points at the current page (or a page under it). */
export function isCurrent(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
