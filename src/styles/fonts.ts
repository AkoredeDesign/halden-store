/**
 * The ONE place the site fonts are chosen.
 *
 * Plus Jakarta Sans for display and body (Phase 7b, option B of the second
 * round at /dev/fonts, picked by the owner in December 2026). One variable
 * file from next/font (self-hosted), covering the weights the site uses:
 * 400 body, 500 large headings, 600 small headings, labels and prices.
 * It defines --font-sans; tokens.css points --font-heading and --font-body
 * at it.
 *
 * Cormorant Garamond 500 for the wordmark only (Phase 7b step 6, picked by the
 * owner from the "Wordmark candidates" on /dev/fonts): the hero HALDEN, the
 * header and phone-menu logo and the footer HALDEN. One weight, one file. It
 * defines --font-serif; tokens.css points --font-wordmark at it. Preloaded:
 * the header logo and the hero wordmark are above the fold on every first
 * screen.
 *
 * display "swap" (Phase 2, owner's decision after the Slow 4G test,
 * BUILD-PLAN.md): the web font always shows, even on a slow first visit. The
 * cost is a tiny layout shift on desktop only, kept small by preloading and
 * by next/font's size-matched fallback (adjustFontFallback), both set
 * explicitly. The hero letters stay hidden until the wordmark font is ready
 * (Hero.tsx), so its swap moves nothing there.
 */
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";

export const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-sans",
});

export const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: "500",
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-serif",
});

/** Class names that define --font-sans and --font-serif; put on <html>. */
export const fontVariables = `${sans.variable} ${serif.variable}`;

export const activeFontLabel = "Plus Jakarta Sans (variable, 400 to 600); wordmark Cormorant Garamond 500";
