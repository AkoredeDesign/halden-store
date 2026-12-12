import type { Money } from "@/types";

const formatters = new Map<string, Intl.NumberFormat>();

/** "$129" for whole amounts, "$129.50" otherwise. Prices use tabular figures in CSS. */
export function formatPrice(money: Money): string {
  const amount = Number.parseFloat(money.amount);
  const whole = Number.isInteger(amount);
  const key = `${money.currencyCode}-${whole}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: money.currencyCode,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    });
    formatters.set(key, formatter);
  }
  return formatter.format(amount);
}
