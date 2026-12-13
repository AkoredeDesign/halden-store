"use client";
/**
 * Colour swatches: named toggle buttons (aria-pressed), one per colour, each
 * with its swatch dot and its name. The gallery crossfades to the chosen colour.
 */
import type { ViewColour } from "@/lib/product-view";
import type { ColourHandle } from "@/types";
import styles from "./BuyControls.module.css";

interface ColourPickerProps {
  colours: readonly ViewColour[];
  colour: ColourHandle;
  onChange: (next: ColourHandle) => void;
}

export function ColourPicker({ colours, colour, onChange }: ColourPickerProps) {
  const active = colours.find((item) => item.handle === colour) ?? colours[0];
  return (
    <div className={styles.block} data-js-only="">
      <p className={styles.label} id="colour-label">
        Colour: <span className={styles.labelValue}>{active.name}</span>
      </p>
      <div className={styles.swatches} role="group" aria-labelledby="colour-label">
        {colours.map((item) => (
          <button
            key={item.handle}
            type="button"
            className={styles.swatch}
            data-swatch={item.handle}
            aria-pressed={item.handle === active.handle}
            onClick={() => onChange(item.handle)}
          >
            {item.name}
          </button>
        ))}
      </div>
    </div>
  );
}
