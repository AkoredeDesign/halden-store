/** Pairing A: Fraunces (headings) and DM Sans (everything else). Weights 400 and 500 each. */
import { DM_Sans, Fraunces } from "next/font/google";

export const heading = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-heading",
});

export const body = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-body",
});

export const label = "A: Fraunces and DM Sans";
