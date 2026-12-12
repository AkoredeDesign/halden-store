/** Pairing B: Newsreader (headings) and Instrument Sans (everything else). Weights 400 and 500 each. */
import { Instrument_Sans, Newsreader } from "next/font/google";

// display "swap" (Phase 2, owner's decision after the Slow 4G test, BUILD-PLAN.md): the web fonts always
// show, even on a slow first visit. "optional" showed Times New Roman and Arial there. The cost is a tiny
// layout shift on desktop only (0.0000774 at 1440x900; 0 at 390), kept small by preloading and by
// next/font's size-matched fallback (adjustFontFallback), both set explicitly below.

export const heading = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-heading",
});

export const body = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-body",
});

export const label = "B: Newsreader and Instrument Sans";
