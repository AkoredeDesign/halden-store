"use client";
/**
 * Size picker, EU 40 to 46 (feedback layer; MOTION.md "Size picker").
 *
 * - Native radio buttons in a radio group, so arrow keys move between sizes and
 *   skip sold-out ones. Sold-out sizes are disabled, struck through, and their
 *   name ends with "Sold out" for screen readers.
 * - The chosen size pops (scale 0.96 to 1, fast token) and the fit hint fades
 *   in beneath it. Reduced motion: no pop, no fade.
 * - "Size guide" opens the drawer (SizeGuideDrawer.tsx).
 * - The block can be highlighted (data-attention) when "Select a size" is
 *   pressed without a size: a soft ring fades in and out, no shaking.
 */
import type { Ref, RefObject } from "react";
import type { ViewVariant } from "@/lib/product-view";
import type { ColourHandle, EuSize, SizeConversion } from "@/types";
import { RulerIcon } from "./icons";
import styles from "./BuyControls.module.css";

interface SizePickerProps {
  ref?: Ref<HTMLDivElement>;
  sizes: readonly EuSize[];
  variants: readonly ViewVariant[];
  colour: ColourHandle;
  size: EuSize | null;
  onChange: (next: EuSize) => void;
  sizeChart: readonly SizeConversion[];
  fitNote: string;
  /** Bumped to play the highlight again. 0: never highlighted. */
  attention: number;
  guideOpen: boolean;
  guideButtonRef: RefObject<HTMLButtonElement | null>;
  onOpenGuide: () => void;
}

export function isAvailable(variants: readonly ViewVariant[], colour: ColourHandle, size: EuSize): boolean {
  return variants.some((variant) => variant.colour === colour && variant.size === size && variant.available);
}

export function fitHint(size: EuSize, sizeChart: readonly SizeConversion[], fitNote: string): string {
  const row = sizeChart.find((item) => item.eu === size);
  return row ? `EU ${size} is about UK ${row.uk} and US ${row.us}. ${fitNote}` : fitNote;
}

export function SizePicker({
  ref,
  sizes,
  variants,
  colour,
  size,
  onChange,
  sizeChart,
  fitNote,
  attention,
  guideOpen,
  guideButtonRef,
  onOpenGuide,
}: SizePickerProps) {
  return (
    <div className={styles.block} data-js-only="">
      <div
        ref={ref}
        className={styles.sizeField}
        data-size-picker=""
        data-attention={attention ? attention % 2 : undefined}
      >
        <div className={styles.sizeHead}>
          <p className={styles.label} id="size-label">
            Size <span className={styles.labelValue}>(EU)</span>
          </p>
          <button
            ref={guideButtonRef}
            type="button"
            className={styles.guideButton}
            aria-haspopup="dialog"
            aria-expanded={guideOpen}
            aria-controls="size-guide"
            onClick={onOpenGuide}
          >
            <RulerIcon />
            Size guide
          </button>
        </div>
        <div className={styles.sizes} role="radiogroup" aria-labelledby="size-label">
          {sizes.map((item) => {
            const available = isAvailable(variants, colour, item);
            return (
              <label key={item} className={styles.size} data-available={available}>
                <input
                  className={styles.sizeInput}
                  type="radio"
                  name="size"
                  value={item}
                  checked={size === item}
                  disabled={!available}
                  onChange={() => onChange(item)}
                />
                <span className={styles.sizeText}>{item}</span>
                {available ? null : <span className="visually-hidden"> Sold out</span>}
              </label>
            );
          })}
        </div>
      </div>
      <p className={styles.hint} data-fit-hint="">
        {size ? (
          <span key={size} className={styles.hintText}>
            {fitHint(size, sizeChart, fitNote)}
          </span>
        ) : null}
      </p>
    </div>
  );
}
