"use client";
/**
 * The selected colour, kept in the URL as ?colour=<handle> with
 * history.replaceState (no navigation, no scroll jump, no new history entry;
 * Next syncs native history calls into its router). On load a valid colour in
 * the URL is applied before the first paint after hydration; an invalid one
 * falls back to the first colour and is removed from the address.
 */
import { useCallback, useLayoutEffect, useState } from "react";
import type { ProductView } from "@/lib/product-view";
import type { ColourHandle } from "@/types";

export const COLOUR_PARAM = "colour";

function writeColour(value: ColourHandle | null) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(COLOUR_PARAM, value);
  else url.searchParams.delete(COLOUR_PARAM);
  const next = `${url.pathname}${url.search}${url.hash}`;
  if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState(null, "", next);
  }
}

export function useProductColour(view: ProductView): [ColourHandle, (next: ColourHandle) => void] {
  const first = view.colours[0].handle;
  const [colour, setColour] = useState<ColourHandle>(first);

  useLayoutEffect(() => {
    const requested = new URLSearchParams(window.location.search).get(COLOUR_PARAM);
    if (requested === null) return;
    const match = view.colours.find((item) => item.handle === requested);
    if (match) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL on mount
      setColour(match.handle);
    } else {
      writeColour(null);
    }
  }, [view.colours]);

  const choose = useCallback((next: ColourHandle) => {
    setColour(next);
    writeColour(next);
  }, []);

  return [colour, choose];
}
