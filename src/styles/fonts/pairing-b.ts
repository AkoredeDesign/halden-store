/** Pairing B: Newsreader (headings) and Instrument Sans (everything else). Weights 400 and 500 each. */
import { Instrument_Sans, Newsreader } from "next/font/google";

export const heading = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  // "optional", not "swap": the preloaded font is used when ready at first paint, and a late font never
  // swaps in mid-view, so layout shift stays 0 (Phase 1 decision, BUILD-PLAN.md).
  display: "optional",
  variable: "--font-heading",
});

export const body = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  // "optional", not "swap": the preloaded font is used when ready at first paint, and a late font never
  // swaps in mid-view, so layout shift stays 0 (Phase 1 decision, BUILD-PLAN.md).
  display: "optional",
  variable: "--font-body",
});

export const label = "B: Newsreader and Instrument Sans";
