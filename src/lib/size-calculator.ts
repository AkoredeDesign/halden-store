/**
 * Foot length to EU size (the size guide calculator, Phase 6a). Pure: no
 * storage, no request. Sizes and lengths come from src/data/sizes.ts.
 *
 * Rule: the measurement is converted to cm and rounded to one decimal, then
 * the smallest size whose foot length is at least that long is suggested
 * (between two sizes, the larger one). Outside footLengthRangeCm there is no
 * suggestion, and the message says which end of the run it missed.
 */
import { CM_PER_INCH, footLengthRangeCm, sizeChart } from "@/data/sizes";
import type { SizeConversion } from "@/types";

export type LengthUnit = "cm" | "in";

export type SizeResult =
  | { kind: "empty" }
  | { kind: "invalid" }
  | { kind: "below"; cm: number }
  | { kind: "above"; cm: number }
  | { kind: "size"; cm: number; size: SizeConversion };

/** "26.5", "26,5", " 10.4 " are numbers; anything else is not. */
export function parseLength(raw: string): number | null {
  const text = raw.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const value = Number.parseFloat(text);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function toCm(value: number, unit: LengthUnit): number {
  return Math.round((unit === "in" ? value * CM_PER_INCH : value) * 10) / 10;
}

export function cmToInches(cm: number): number {
  return Math.round((cm / CM_PER_INCH) * 10) / 10;
}

export function suggestSize(raw: string, unit: LengthUnit): SizeResult {
  if (!raw.trim()) return { kind: "empty" };
  const value = parseLength(raw);
  if (value === null) return { kind: "invalid" };
  const cm = toCm(value, unit);
  if (cm < footLengthRangeCm.min) return { kind: "below", cm };
  if (cm > footLengthRangeCm.max) return { kind: "above", cm };
  const size = sizeChart.find((row) => row.footCm >= cm) ?? sizeChart[sizeChart.length - 1];
  return { kind: "size", cm, size };
}

function formatLength(cm: number, unit: LengthUnit): string {
  return unit === "in" ? `${cmToInches(cm)} in` : `${cm} cm`;
}

/** The sentence shown (and announced) for a result. */
export function describeResult(result: SizeResult, unit: LengthUnit): string {
  const first = sizeChart[0];
  const last = sizeChart[sizeChart.length - 1];
  const unitName = unit === "in" ? "inches" : "centimetres";
  switch (result.kind) {
    case "empty":
      return `Enter your foot length in ${unitName}.`;
    case "invalid":
      return unit === "in" ? "Enter a number, like 10.4." : "Enter a number, like 26.5.";
    case "below":
      return `${formatLength(result.cm, unit)} is shorter than our smallest size. EU ${first.eu} fits a foot from ${formatLength(footLengthRangeCm.min, unit)} to ${formatLength(first.footCm, unit)}. Check the measurement and the unit.`;
    case "above":
      return `${formatLength(result.cm, unit)} is longer than our largest size. EU ${last.eu} fits a foot up to ${formatLength(last.footCm, unit)}. Check the measurement and the unit.`;
    case "size":
      return `For a foot of ${formatLength(result.cm, unit)}, we suggest EU ${result.size.eu} (about UK ${result.size.uk}, US ${result.size.us}). Then check the fit note for the style.`;
  }
}
