/**
 * Pairing C: Instrument Serif (headings) and Inter Tight (everything else).
 * Instrument Serif ships one weight (400), so headings use 400 only here.
 */
import { Instrument_Serif, Inter_Tight } from "next/font/google";

export const heading = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-heading",
});

export const body = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-body",
});

export const label = "C: Instrument Serif and Inter Tight";
