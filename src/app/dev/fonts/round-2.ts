/**
 * Font samples (development only). The extra families load only on
 * /dev/fonts, which is a 404 in production; the site's own font stays in
 * src/styles/fonts.ts. Every family: next/font/google, display swap.
 *
 * Rule shown by every option: the display family is used only at 28 px and
 * above; smaller headings use the body family in a semibold weight.
 * Newsreader and Instrument Sans (the old pairing) were removed in Phase 7b.
 */
import { Bodoni_Moda, Jost } from "next/font/google";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
  variable: "--round2-display-a",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "600"],
  display: "swap",
  preload: false,
  variable: "--round2-sans-c",
});

export interface Round2Option {
  id: "site" | "a" | "c";
  label: string;
  note: string;
  /** next/font classes that define the option's CSS variables (the site font is already on <html>). */
  fontClasses: string;
}

export const round2Options: readonly Round2Option[] = [
  {
    id: "site",
    label: "Plus Jakarta Sans (active on the site)",
    note: "One family at the site's own tokens. Large headings 500, tracking -0.03em, tight leading. Small headings, card names and prices 600. Body 400.",
    fontClasses: "",
  },
  {
    id: "a",
    label: "Bodoni Moda over Plus Jakarta Sans (experiment)",
    note: "Display 400 (hero) and 500 (section heading), tracking -0.01em. Body the site font.",
    fontClasses: bodoni.variable,
  },
  {
    id: "c",
    label: "Jost (experiment)",
    note: "One family. Display 300 (hero) and 400 (section heading). Body 400, small headings 600.",
    fontClasses: jost.variable,
  },
];
