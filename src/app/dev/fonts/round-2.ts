/**
 * Font comparison, round 2 (Phase 7b, development only). These families load
 * only on /dev/fonts, which is a 404 in production; the site's own fonts stay
 * in src/styles/fonts.ts. Every family: next/font/google, display swap.
 *
 * Rule shown by every option: the display family is used only at 28 px and
 * above; smaller headings use the body family in a semibold weight. So each
 * body family also loads 600 here, even where the option names other weights
 * (Instrument Sans, Jost).
 */
import { Bodoni_Moda, Instrument_Sans, Jost, Plus_Jakarta_Sans } from "next/font/google";
import * as control from "@/styles/fonts/pairing-b";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
  variable: "--round2-display-a",
});

/** Body for A and D. 400 for text, 500 for the button, 600 for small headings. */
const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  preload: false,
  variable: "--round2-body-a",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
  preload: false,
  variable: "--round2-sans-b",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "600"],
  display: "swap",
  preload: false,
  variable: "--round2-sans-c",
});

export interface Round2Option {
  id: "a" | "b" | "c" | "d";
  label: string;
  note: string;
  /** next/font classes that define the option's CSS variables. */
  fontClasses: string;
}

export const round2Options: readonly Round2Option[] = [
  {
    id: "a",
    label: "A: Bodoni Moda and Instrument Sans",
    note: "Display 400 (hero) and 500 (section heading), tracking -0.01em. Body Instrument Sans 400, small headings 600.",
    fontClasses: `${bodoni.variable} ${instrumentSans.variable}`,
  },
  {
    id: "b",
    label: "B: Plus Jakarta Sans",
    note: "One family. Display 500 (hero) and 600 (section heading), tracking -0.03em, line-height 1. Body 500, small headings 600.",
    fontClasses: jakarta.variable,
  },
  {
    id: "c",
    label: "C: Jost",
    note: "One family. Display 300 (hero) and 400 (section heading). Body 400, small headings 600.",
    fontClasses: jost.variable,
  },
  {
    id: "d",
    label: "D: Newsreader and Instrument Sans (control, active on the site)",
    note: "The current pairing at the site's own sizes. Small headings Instrument Sans 600 under the same rule.",
    fontClasses: `${control.heading.variable} ${instrumentSans.variable}`,
  },
];
