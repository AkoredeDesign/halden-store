import type { EuSize, FitGuide, SizeConversion } from "@/types";

/** EU 40 to 46, the full size run for every product. */
export const euSizes: readonly EuSize[] = ["40", "41", "42", "43", "44", "45", "46"];

/**
 * Foot length per size: the common conversion where an EU size is the last
 * length in Paris points (2/3 cm) and the last is about 1.5 cm longer than the
 * foot, so the longest foot for a size is EU / 1.5 - 1.5 cm, rounded to one
 * decimal. Approximate, like the UK and US columns.
 *
 * EU to UK and US men's equivalents. A common conversion; see PLACEHOLDERS.md
 * (to be confirmed before any real production).
 */
export const sizeChart: readonly SizeConversion[] = [
  { eu: "40", uk: "6.5", us: "7.5", footCm: 25.2 },
  { eu: "41", uk: "7", us: "8", footCm: 25.8 },
  { eu: "42", uk: "8", us: "9", footCm: 26.5 },
  { eu: "43", uk: "9", us: "10", footCm: 27.2 },
  { eu: "44", uk: "9.5", us: "10.5", footCm: 27.8 },
  { eu: "45", uk: "10.5", us: "11.5", footCm: 28.5 },
  { eu: "46", uk: "11", us: "12", footCm: 29.2 },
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
      { product: "soren", fit: "Runs slightly large. Size down if between sizes." },
      { product: "quay", fit: "True to size." },
    ],
  },
  {
    collection: "cork",
    summary: "Tobin is true to size. Marlo runs narrow.",
    notes: [
      { product: "marlo", fit: "Runs narrow. Size up for wide feet." },
      { product: "tobin", fit: "True to size." },
    ],
  },
];

/** Centimetres per inch, for the size calculator and the inch column. */
export const CM_PER_INCH = 2.54;

/**
 * Foot lengths the size run covers, in cm: from one size step (2/3 cm, rounded)
 * below the EU 40 length up to the EU 46 length.
 */
export const footLengthRangeCm = { min: 24.5, max: 29.2 } as const;
