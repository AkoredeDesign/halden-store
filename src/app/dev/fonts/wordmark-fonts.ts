/**
 * Wordmark candidates (Phase 7b step 5, development only). These families
 * load only on /dev/fonts, which is a 404 in production. Cormorant Garamond
 * 500 was picked (step 6) and now ships from src/styles/fonts.ts
 * (--font-serif); its row here uses that same file, not a copy. Every family: next/font/google
 * (self-hosted), latin subset, display swap, not preloaded. All are under the
 * SIL Open Font License (Google Fonts).
 *
 * Each candidate is shown at one weight (500 where the family has it, else its
 * only weight, 400). Hero tracking: -0.02em for every candidate, so their
 * widths compare; the reference keeps the live site values.
 */
import { Bodoni_Moda, Instrument_Serif, Italiana, Marcellus, Tenor_Sans } from "next/font/google";

const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap", preload: false, variable: "--wm-instrument" });
const bodoni = Bodoni_Moda({ subsets: ["latin"], weight: "500", display: "swap", preload: false, variable: "--wm-bodoni" });
const marcellus = Marcellus({ subsets: ["latin"], weight: "400", display: "swap", preload: false, variable: "--wm-marcellus" });
const italiana = Italiana({ subsets: ["latin"], weight: "400", display: "swap", preload: false, variable: "--wm-italiana" });
const tenor = Tenor_Sans({ subsets: ["latin"], weight: "400", display: "swap", preload: false, variable: "--wm-tenor" });

export interface WordmarkCandidate {
  id: string;
  name: string;
  /** The CSS custom property next/font defines with the family. */
  cssVar: string;
  /** next/font class that defines cssVar (empty for the site font, already on <html>). */
  className: string;
  /** Weights for the hero HALDEN, the header logo and the footer wordmark. */
  weights: { hero: number; header: number; footer: number };
  /** Hero tracking, in em. */
  heroTracking: number;
  /** Header "Halden" tracking and the caps version's (slightly wider), in em. */
  headerTracking: number;
  headerCapsTracking: number;
  /** Footer wordmark tracking, in em. */
  footerTracking: number;
  note: string;
}

const CANDIDATE_TRACKING = { heroTracking: -0.02, headerTracking: 0.02, headerCapsTracking: 0.1, footerTracking: 0.02 };

export const wordmarkCandidates: readonly WordmarkCandidate[] = [
  {
    id: "reference",
    name: "Plus Jakarta Sans (reference, the wordmark before step 6)",
    cssVar: "--font-sans",
    className: "",
    // As on the live site: hero 500 at -0.04em; header and footer 600 at 0.02em.
    weights: { hero: 500, header: 600, footer: 600 },
    heroTracking: -0.04,
    headerTracking: 0.02,
    headerCapsTracking: 0.1,
    footerTracking: 0.02,
    note: "The site font, with the wordmark values used before step 6. Variable file (one file for every weight).",
  },
  {
    id: "cormorant",
    name: "Cormorant Garamond 500 (live wordmark)",
    cssVar: "--font-serif",
    className: "",
    weights: { hero: 500, header: 500, footer: 500 },
    ...CANDIDATE_TRACKING,
    note: "Old-style serif, high contrast, small x-height. Picked in step 6; the live header logo uses the caps version.",
  },
  {
    id: "instrument",
    name: "Instrument Serif 400",
    cssVar: "--wm-instrument",
    className: instrument.variable,
    weights: { hero: 400, header: 400, footer: 400 },
    ...CANDIDATE_TRACKING,
    note: "Condensed display serif; one weight only (400).",
  },
  {
    id: "bodoni",
    name: "Bodoni Moda 500",
    cssVar: "--wm-bodoni",
    className: bodoni.variable,
    weights: { hero: 500, header: 500, footer: 500 },
    ...CANDIDATE_TRACKING,
    note: "Didone, hairline serifs; the round 2 display experiment.",
  },
  {
    id: "marcellus",
    name: "Marcellus 400",
    cssVar: "--wm-marcellus",
    className: marcellus.variable,
    weights: { hero: 400, header: 400, footer: 400 },
    ...CANDIDATE_TRACKING,
    note: "Flared, inscriptional capitals; one weight only (400).",
  },
  {
    id: "italiana",
    name: "Italiana 400",
    cssVar: "--wm-italiana",
    className: italiana.variable,
    weights: { hero: 400, header: 400, footer: 400 },
    ...CANDIDATE_TRACKING,
    note: "Thin, high-contrast display; one weight only (400).",
  },
  {
    id: "tenor",
    name: "Tenor Sans 400",
    cssVar: "--wm-tenor",
    className: tenor.variable,
    weights: { hero: 400, header: 400, footer: 400 },
    ...CANDIDATE_TRACKING,
    note: "Humanist sans with classical proportions; one weight only (400).",
  },
];
