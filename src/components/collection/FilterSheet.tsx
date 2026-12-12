"use client";
/**
 * Filter sheet for phones and tablets (feedback layer): a bottom sheet that
 * slides up with ease-out (transform only) over a fading backdrop.
 * Modal dialog: focus trap, Escape, scroll lock, focus back to the Filter
 * button. Choices are a draft until "Show N shoes" applies them; closing
 * without it keeps the filters as they were. 44 px targets throughout.
 */
import { useEffect, useRef, type RefObject } from "react";
import {
  activeFilterCount,
  applyFilters,
  shoesLabel,
  toggleFilter,
  withoutFilters,
  type CollectionItem,
  type FilterOptions,
  type FilterState,
} from "@/lib/collection-filter";
import { useModal } from "@/lib/use-modal";
import { CloseIcon } from "@/components/header/icons";
import { FilterGroups } from "./FilterGroups";
import styles from "./FilterSheet.module.css";

/** At this width the filters are inline, so an open sheet closes. */
const INLINE_FILTERS_QUERY = "(min-width: 1024px)";

interface FilterSheetProps {
  open: boolean;
  draft: FilterState;
  onDraftChange: (next: FilterState) => void;
  onApply: () => void;
  onClose: () => void;
  items: readonly CollectionItem[];
  options: FilterOptions;
  returnFocusRef: RefObject<HTMLElement | null>;
}

export function FilterSheet({ open, draft, onDraftChange, onApply, onClose, items, options, returnFocusRef }: FilterSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useModal({ open, panelRef, initialFocusRef: closeRef, returnFocusRef, onClose });

  useEffect(() => {
    if (!open) return;
    const query = window.matchMedia(INLINE_FILTERS_QUERY);
    const onChange = () => {
      if (query.matches) onClose();
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [open, onClose]);

  const count = applyFilters(items, draft, options).length;

  return (
    <div className={styles.root} data-open={open} inert={!open}>
      <div className={styles.backdrop} onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        id="filter-sheet"
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="filter-sheet-title"
      >
        <div className={styles.head}>
          <h2 id="filter-sheet-title" className={styles.title}>
            Filter
          </h2>
          <button ref={closeRef} type="button" className={styles.close} onClick={onClose}>
            <CloseIcon />
            <span className="visually-hidden">Close filters</span>
          </button>
        </div>
        <div className={styles.body}>
          <FilterGroups
            options={options}
            state={draft}
            layout="sheet"
            onToggle={(group, value) => onDraftChange(toggleFilter(draft, group, value))}
          />
        </div>
        <div className={styles.foot}>
          <button
            type="button"
            className={styles.clear}
            onClick={() => onDraftChange(withoutFilters(draft))}
            disabled={activeFilterCount(draft) === 0}
          >
            Clear all
          </button>
          <button type="button" className={styles.apply} onClick={onApply}>
            Show {shoesLabel(count)}
          </button>
        </div>
      </div>
    </div>
  );
}
