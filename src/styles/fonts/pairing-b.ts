/** Pairing B: Newsreader (headings) and Instrument Sans (everything else). Weights 400 and 500 each. */
import { Instrument_Sans, Newsreader } from "next/font/google";

export const heading = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-heading",
});

export const body = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-body",
});

export const label = "B: Newsreader and Instrument Sans";
