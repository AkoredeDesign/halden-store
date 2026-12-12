/** Pairing B: Newsreader (headings) and Instrument Sans (everything else). Weights 400 and 500 each. */
import { Instrument_Sans, Newsreader } from "next/font/google";

// "swap" with the size-matched fallback was re-tested on 2026-12-12: CLS 0.0000774 at 1440x900 on Slow 4G
// (nav and headline move as the fonts swap in), so "optional" stays. Numbers in BUILD-PLAN.md.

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
