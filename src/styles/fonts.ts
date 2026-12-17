/**
 * The ONE place the site font is chosen.
 *
 * Plus Jakarta Sans for display and body (Phase 7b, option B of the second
 * round at /dev/fonts, picked by the owner in December 2026). One variable
 * file from next/font (self-hosted), covering the weights the site uses:
 * 400 body, 500 large headings, 600 small headings, labels and prices.
 * It defines --font-sans; tokens.css points --font-heading and --font-body
 * at it.
 *
 * display "swap" (Phase 2, owner's decision after the Slow 4G test,
 * BUILD-PLAN.md): the web font always shows, even on a slow first visit. The
 * cost is a tiny layout shift on desktop only, kept small by preloading and
 * by next/font's size-matched fallback (adjustFontFallback), both set
 * explicitly.
 */
import { Plus_Jakarta_Sans } from "next/font/google";

export const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-sans",
});

/** Class name that defines --font-sans; put on <html>. */
export const fontVariables = sans.variable;

export const activeFontLabel = "Plus Jakarta Sans (variable, 400 to 600)";
