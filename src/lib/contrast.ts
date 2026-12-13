/**
 * Contrast rules for the Halden palette (WCAG 2.x relative luminance).
 *
 * Colour values are NOT repeated here: they live in src/styles/tokens.css.
 * `npm run check:tokens` reads the palette from that file and runs every pair
 * below, so a palette change that breaks a rule fails the check.
 */

export type PaletteName = "oatmeal" | "sand" | "stone" | "cork" | "cognac" | "espresso" | "umber";

/**
 * Where a pairing may be used.
 * - "text": any text, including small body text (needs 4.5:1).
 * - "large-text": 24 px and up, or 18.66 px bold and up (needs 3:1).
 * - "icon" and "button-fill": non-text UI (needs 3:1).
 */
export type ContrastUse = "text" | "large-text" | "icon" | "button-fill";

export interface ContrastPair {
  foreground: PaletteName;
  background: PaletteName;
  /** Ratio stated in the brief, to one decimal. */
  expected: number;
  /** The only uses this pairing is allowed for. */
  allowedUses: readonly ContrastUse[];
  note?: string;
}

export const minimumRatio: Record<ContrastUse, number> = {
  text: 4.5,
  "large-text": 3,
  icon: 3,
  "button-fill": 3,
};

/** Pairs listed in docs/halden-brief.md ("Contrast"). */
export const contrastPairs: readonly ContrastPair[] = [
  { foreground: "espresso", background: "oatmeal", expected: 13.9, allowedUses: ["text", "large-text", "icon", "button-fill"] },
  { foreground: "umber", background: "oatmeal", expected: 5.6, allowedUses: ["text", "large-text", "icon"] },
  { foreground: "umber", background: "sand", expected: 4.7, allowedUses: ["text", "large-text", "icon"] },
  { foreground: "cognac", background: "oatmeal", expected: 4.6, allowedUses: ["text", "large-text", "icon", "button-fill"] },
  {
    foreground: "cognac",
    background: "sand",
    expected: 3.9,
    allowedUses: ["large-text", "icon", "button-fill"],
    note: "On cards (sand), cognac is for button fills, icons and large text only, never small body text.",
  },
];

/**
 * Semantic pairings the components rely on. Resolved through tokens.css to
 * palette values, then held to the minimum for their use.
 */
export const semanticContrastPairs: readonly { foreground: string; background: string; use: ContrastUse }[] = [
  { foreground: "--color-text", background: "--color-page", use: "text" },
  { foreground: "--color-text", background: "--color-surface", use: "text" },
  { foreground: "--color-text-muted", background: "--color-page", use: "text" },
  { foreground: "--color-text-muted", background: "--color-surface", use: "text" },
  { foreground: "--color-accent", background: "--color-page", use: "text" },
  { foreground: "--color-accent-contrast", background: "--color-accent", use: "text" },
  { foreground: "--color-dark-text", background: "--color-dark-bg", use: "text" },
  { foreground: "--color-dark-text-muted", background: "--color-dark-bg", use: "text" },
  { foreground: "--color-text", background: "--color-hero-from", use: "text" },
  { foreground: "--color-text-muted", background: "--color-hero-from", use: "text" },
  { foreground: "--color-text", background: "--color-tile-loafer", use: "text" },
  { foreground: "--color-text", background: "--color-tile-cork", use: "text" },
  { foreground: "--color-error", background: "--color-page", use: "text" },
  { foreground: "--color-input-border", background: "--color-page", use: "icon" },
  { foreground: "--color-focus-ring", background: "--color-page", use: "icon" },
  { foreground: "--color-focus-ring", background: "--color-surface", use: "icon" },
  { foreground: "--color-focus-ring-on-dark", background: "--color-dark-bg", use: "icon" },
];

/** Hex string (#rgb or #rrggbb) to relative luminance. */
export function relativeLuminance(hex: string): number {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const channels = [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const a = relativeLuminance(foregroundHex);
  const b = relativeLuminance(backgroundHex);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export interface PairResult {
  pair: ContrastPair;
  ratio: number;
  problems: string[];
}

/**
 * Checks every pair: the measured ratio must round to the brief's figure, must
 * meet the minimum for every allowed use, and a pair below 4.5:1 must not be
 * allowed for small text.
 */
export function checkContrastPairs(palette: Record<PaletteName, string>, pairs: readonly ContrastPair[] = contrastPairs): PairResult[] {
  return pairs.map((pair) => {
    const ratio = contrastRatio(palette[pair.foreground], palette[pair.background]);
    const problems: string[] = [];
    const rounded = Math.round(ratio * 10) / 10;
    if (Math.abs(rounded - pair.expected) > 0.05) {
      problems.push(`measured ${ratio.toFixed(2)} does not match the brief's ${pair.expected}`);
    }
    for (const use of pair.allowedUses) {
      if (ratio < minimumRatio[use]) {
        problems.push(`${ratio.toFixed(2)} is below ${minimumRatio[use]} needed for ${use}`);
      }
    }
    if (ratio < minimumRatio.text && pair.allowedUses.includes("text")) {
      problems.push("below 4.5:1 so it must not be allowed for small text");
    }
    return { pair, ratio, problems };
  });
}
