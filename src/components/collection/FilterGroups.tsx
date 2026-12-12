"use client";
/**
 * The three filter groups (Colour, Size, Price) as toggle buttons. Used inline
 * on desktop and inside the filter sheet on phones and tablets.
 * Each option is a button with aria-pressed; each group is a fieldset.
 */
import type { FilterGroup, FilterOptions, FilterState } from "@/lib/collection-filter";
import styles from "./FilterGroups.module.css";

interface FilterGroupsProps {
  options: FilterOptions;
  state: FilterState;
  onToggle: (group: FilterGroup, value: string) => void;
  layout: "inline" | "sheet";
}

export function FilterGroups({ options, state, onToggle, layout }: FilterGroupsProps) {
  return (
    <div className={styles.groups} data-layout={layout}>
      {options.colours.length ? (
        <fieldset className={styles.group}>
          <legend className={styles.legend}>Colour</legend>
          <div className={styles.options}>
            {options.colours.map((colour) => (
              <button
                key={colour.handle}
                type="button"
                className={`${styles.option} ${styles.swatch}`}
                data-swatch={colour.handle}
                aria-pressed={state.colours.includes(colour.handle)}
                onClick={() => onToggle("colours", colour.handle)}
              >
                {colour.name}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      {options.sizes.length ? (
        <fieldset className={styles.group}>
          <legend className={styles.legend}>Size (EU)</legend>
          <div className={styles.options}>
            {options.sizes.map((size) => (
              <button
                key={size}
                type="button"
                className={`${styles.option} ${styles.size}`}
                aria-pressed={state.sizes.includes(size)}
                onClick={() => onToggle("sizes", size)}
              >
                {size}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      {options.prices.length ? (
        <fieldset className={styles.group}>
          <legend className={styles.legend}>Price</legend>
          <div className={styles.options}>
            {options.prices.map((range) => (
              <button
                key={range.id}
                type="button"
                className={styles.option}
                aria-pressed={state.prices.includes(range.id)}
                onClick={() => onToggle("prices", range.id)}
              >
                {range.label}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
    </div>
  );
}
