import type { EuSize, FitGuide, SizeConversion } from "@/types";

/** EU 40 to 46, the full size run for every product. */
export const euSizes: readonly EuSize[] = ["40", "41", "42", "43", "44", "45", "46"];

/**
 * EU to UK and US men's equivalents. A common conversion; see PLACEHOLDERS.md
 * (to be confirmed before any real production).
 */
export const sizeChart: readonly SizeConversion[] = [
  { eu: "40", uk: "6.5", us: "7.5" },
  { eu: "41", uk: "7", us: "8" },
  { eu: "42", uk: "8", us: "9" },
  { eu: "43", uk: "9", us: "10" },
  { eu: "44", uk: "9.5", us: "10.5" },
  { eu: "45", uk: "10.5", us: "11.5" },
  { eu: "46", uk: "11", us: "12" },
];

/** Fit notes per collection, taken from the brief's catalogue table. */
export const fitGuides: readonly FitGuide[] = [
  {
    collection: "court",
    summary: "Most court styles are true to size.",
    notes: [
      { product: "ashby", fit: "True to size." },
      { product: "calder", fit: "True to size." },
      { product: "merrow", fit: "Size up if between sizes." },
    ],
  },
  {
    collection: "loafer",
    summary: "Ellis and Quay are true to size. The unlined Soren runs slightly large.",
    notes: [
      { product: "ellis", fit: "True to size." },
      { product: "soren", fit: "Runs slightly large, size down if between sizes." },
      { product: "quay", fit: "True to size." },
    ],
  },
  {
    collection: "cork",
    summary: "Tobin is true to size. Marlo runs narrow.",
    notes: [
      { product: "marlo", fit: "Runs narrow, size up for wide feet." },
      { product: "tobin", fit: "True to size." },
    ],
  },
];
