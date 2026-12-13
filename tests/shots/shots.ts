/**
 * The key screenshots for a phase: at most 3 pages x 2 widths (390 and 1440)
 * = 6 files in docs/screenshots/<phase>/. Edit the list for the phase being
 * reviewed (the pages it changed); keep it to 3 pages.
 */
export const SHOT_PAGES: readonly { name: string; path: string }[] = [
  { name: "product-ashby", path: "/products/ashby" },
  { name: "product-soren-espresso", path: "/products/soren?colour=espresso" },
  { name: "product-marlo", path: "/products/marlo" },
];

export const SHOT_SIZES = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
] as const;

export const MAX_SHOTS = 6;
