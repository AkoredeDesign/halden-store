"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** Shows the computed value of a CSS custom property (read from tokens.css at runtime). */
export function TokenValue({ name }: { name: string }) {
  const value = useSyncExternalStore(
    noop,
    () => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
    () => "",
  );
  return <code>{value || " "}</code>;
}
