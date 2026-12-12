"use client";
/**
 * Collection browser: toolbar (count, sort, filters), active-filter chips, the
 * product grid and its empty state. Filtering and sorting run here, over the
 * items the server page passes in (src/lib/collection-filter.ts).
 *
 * URL state: the view is written to the query string with history.replaceState
 * (no navigation, no scroll jump, no new history entry), and read back on
 * load, so a refreshed or shared URL shows the same view. Next.js syncs native
 * history calls into its router (docs: linking-and-navigating.md).
 *
 * Without JavaScript the server HTML lists every product in Featured order and
 * the controls are hidden ([data-js-only], styled by a <noscript> rule in the
 * root layout), since they cannot work.
 */
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  activeChips,
  activeFilterCount,
  applyFilters,
  DEFAULT_FILTER_STATE,
  parseFilterState,
  sameFilterState,
  serializeFilterState,
  shoesLabel,
  SORT_OPTIONS,
  toggleFilter,
  withoutFilters,
  type CollectionItem,
  type FilterOptions,
  type FilterState,
  type SortId,
} from "@/lib/collection-filter";
import { VIEW_PENDING } from "@/lib/motion-attributes";
import { FilterGroups } from "./FilterGroups";
import { FilterSheet } from "./FilterSheet";
import { ProductGrid } from "./ProductGrid";
import styles from "./CollectionBrowser.module.css";

interface CollectionBrowserProps {
  items: readonly CollectionItem[];
  options: FilterOptions;
}

export function CollectionBrowser({ items, options }: CollectionBrowserProps) {
  const [state, setState] = useState<FilterState>(DEFAULT_FILTER_STATE);
  const [announcement, setAnnouncement] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<FilterState>(DEFAULT_FILTER_STATE);
  /** Bumped on every user change, so the grid knows to play the "filtered" fade. */
  const [changeId, setChangeId] = useState(0);
  const filterButtonRef = useRef<HTMLButtonElement>(null);

  const shown = useMemo(() => applyFilters(items, state, options), [items, state, options]);

  // Restore the view from the URL before the first paint after hydration. The
  // server HTML is the default view, so this only changes something for a
  // filtered or sorted URL. (A layout effect, not render, because the server
  // cannot know the query string of a static page.)
  // On a filtered URL the head script hid the browser (VIEW_PENDING, see
  // src/lib/no-flash.ts) so the default view is never painted; it is shown
  // again here, in the same frame as the URL state (or the default view, for
  // invalid values).
  useLayoutEffect(() => {
    const fromUrl = parseFilterState(window.location.search, options);
    const showView = () => document.documentElement.removeAttribute(VIEW_PENDING);
    if (sameFilterState(fromUrl, DEFAULT_FILTER_STATE)) {
      showView();
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL on mount
    setState(fromUrl);
    showView();
    // Normalise the address (drops unknown values) without a navigation.
    const search = serializeFilterState(fromUrl, window.location.search);
    if (search !== window.location.search) {
      window.history.replaceState(null, "", `${window.location.pathname}${search}${window.location.hash}`);
    }
  }, [options]);

  const update = useCallback(
    (next: FilterState) => {
      setState(next);
      setChangeId((id) => id + 1);
      const count = applyFilters(items, next, options).length;
      // A trailing no-break space alternates, so the same count is announced again.
      setAnnouncement((previous) => {
        const text = `${shoesLabel(count)} shown`;
        return previous === text ? `${text} ` : text;
      });
      const search = serializeFilterState(next, window.location.search);
      window.history.replaceState(null, "", `${window.location.pathname}${search}${window.location.hash}`);
    },
    [items, options],
  );

  const openSheet = () => {
    setDraft(state);
    setSheetOpen(true);
  };
  const closeSheet = useCallback(() => setSheetOpen(false), []);
  const applySheet = () => {
    setSheetOpen(false);
    if (!sameFilterState(draft, state)) update(draft);
  };

  const chips = activeChips(state, options);
  const active = activeFilterCount(state);

  return (
    <div className={styles.browser}>
      <h2 className="visually-hidden">Filter and sort</h2>
      <div className={styles.toolbar}>
        <button
          ref={filterButtonRef}
          type="button"
          className={styles.filterButton}
          data-js-only=""
          aria-haspopup="dialog"
          aria-expanded={sheetOpen}
          aria-controls="filter-sheet"
          aria-label={active ? `Filter, ${active} active` : undefined}
          onClick={openSheet}
        >
          <FilterIcon />
          Filter
          {active ? (
            <span className={styles.badge} aria-hidden="true">
              {active}
            </span>
          ) : null}
        </button>

        <div className={styles.inlineFilters} data-js-only="">
          <FilterGroups
            options={options}
            state={state}
            layout="inline"
            onToggle={(group, value) => update(toggleFilter(state, group, value))}
          />
        </div>

        <div className={styles.sort} data-js-only="">
          <label htmlFor="collection-sort" className={styles.sortLabel}>
            Sort by
          </label>
          <div className={styles.selectWrap}>
            <select
              id="collection-sort"
              className={styles.select}
              value={state.sort}
              onChange={(event) => update({ ...state, sort: event.target.value as SortId })}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronIcon />
          </div>
        </div>
      </div>

      <div className={styles.status}>
        <p className={styles.count}>{shoesLabel(shown.length)}</p>
        {chips.length ? (
          <ul className={styles.chips} aria-label="Active filters">
            {chips.map((chip) => (
              <li key={`${chip.group}-${chip.value}`}>
                <button
                  type="button"
                  className={styles.chip}
                  aria-label={`Remove filter: ${chip.label}`}
                  onClick={() => update(toggleFilter(state, chip.group, chip.value))}
                >
                  {chip.label}
                  <CrossIcon />
                </button>
              </li>
            ))}
            <li>
              <button type="button" className={styles.clearAll} onClick={() => update(withoutFilters(state))}>
                Clear all
              </button>
            </li>
          </ul>
        ) : null}
      </div>

      <p className="visually-hidden" role="status">
        {announcement}
      </p>

      {shown.length ? (
        <ProductGrid items={shown} state={state} options={options} changeId={changeId} />
      ) : (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No shoes match these filters.</p>
          <p className={styles.emptyText}>Remove a filter, or clear them all to see the whole collection.</p>
          <button type="button" className={styles.emptyButton} onClick={() => update(withoutFilters(state))}>
            Clear all filters
          </button>
        </div>
      )}

      <FilterSheet
        open={sheetOpen}
        draft={draft}
        onDraftChange={setDraft}
        onApply={applySheet}
        onClose={closeSheet}
        items={items}
        options={options}
        returnFocusRef={filterButtonRef}
      />
    </div>
  );
}

function FilterIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 7h16M7 12h10M10 17h4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg className={styles.chevron} width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}
