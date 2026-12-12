/**
 * Collection filters and sort: plain functions over the typed catalogue, used
 * on the server (to build the options) and in the browser (to filter, sort and
 * keep the URL in step). No React, no catalogue import, so the browser bundle
 * only carries the small serialisable items the page passes in.
 *
 * Rules
 * - Within a group the options are alternatives (Stone OR Sand); groups narrow
 *   each other (colour AND size AND price).
 * - Colour options come from the page's products only, in catalogue colour order.
 * - Price ranges are derived once from the whole catalogue (three bands by
 *   count, edges rounded down to $10), so a price URL means the same on every
 *   page; a page shows only the bands that hold at least one of its products.
 * - URL: ?colour=stone,sand&size=42&price=under-120&sort=price-asc. Defaults
 *   are left out; unknown values are dropped; other parameters are kept.
 */
import type { ColourHandle, ColourName, EuSize } from "@/types";
import type { CardProduct } from "./card-product";

export interface CollectionItem {
  card: CardProduct;
  /** Price in whole currency units, for filtering and sorting. */
  price: number;
  colours: readonly ColourHandle[];
  /** Sizes with at least one variant for sale (in any colour). */
  sizes: readonly EuSize[];
  /** Sizes for sale per colour (sample stock), for the size filter under a colour filter. */
  sizesByColour: Partial<Record<ColourHandle, readonly EuSize[]>>;
  /** Carries the sample "New" tag (drives the Newest sort). */
  isNew: boolean;
}

export interface PriceRange {
  id: string;
  label: string;
  /** Inclusive lower bound. */
  min: number;
  /** Exclusive upper bound; null for the top band. */
  max: number | null;
}

export interface FilterOptions {
  colours: readonly { handle: ColourHandle; name: ColourName }[];
  sizes: readonly EuSize[];
  prices: readonly PriceRange[];
}

export const SORT_OPTIONS = [
  { id: "featured", label: "Featured" },
  { id: "price-asc", label: "Price, low to high" },
  { id: "price-desc", label: "Price, high to low" },
  { id: "newest", label: "Newest" },
  { id: "name", label: "Name, A to Z" },
] as const;

export type SortId = (typeof SORT_OPTIONS)[number]["id"];

export interface FilterState {
  colours: readonly ColourHandle[];
  sizes: readonly EuSize[];
  prices: readonly string[];
  sort: SortId;
}

export const DEFAULT_FILTER_STATE: FilterState = { colours: [], sizes: [], prices: [], sort: "featured" };

/** URL parameter names. */
export const FILTER_PARAMS = { colour: "colour", size: "size", price: "price", sort: "sort" } as const;

const PRICE_STEP = 10;
const BANDS = 3;

function formatDollars(amount: number): string {
  return `$${amount}`;
}

/**
 * Three price bands from the catalogue's prices: split the sorted prices into
 * thirds by count and round each edge down to $10. For the Halden catalogue
 * ($109 to $215): under $120, $120 to $179, $180 and over.
 */
export function derivePriceRanges(prices: readonly number[]): PriceRange[] {
  const sorted = [...prices].sort((a, b) => a - b);
  const edges: number[] = [];
  for (let band = 1; band < BANDS; band += 1) {
    const index = Math.min(sorted.length - 1, Math.round((sorted.length * band) / BANDS));
    const edge = Math.floor(sorted[index] / PRICE_STEP) * PRICE_STEP;
    if (edge > (edges.at(-1) ?? -Infinity)) edges.push(edge);
  }
  const ranges: PriceRange[] = [];
  edges.forEach((edge, index) => {
    const min = index === 0 ? 0 : edges[index - 1];
    ranges.push({
      id: index === 0 ? `under-${edge}` : `${min}-${edge - 1}`,
      label: index === 0 ? `Under ${formatDollars(edge)}` : `${formatDollars(min)} to ${formatDollars(edge - 1)}`,
      min,
      max: edge,
    });
  });
  const top = edges.at(-1) ?? 0;
  ranges.push({ id: `${top}-plus`, label: `${formatDollars(top)} and over`, min: top, max: null });
  return ranges;
}

function inRange(price: number, range: PriceRange): boolean {
  return price >= range.min && (range.max === null || price < range.max);
}

const COLOUR_ORDER: readonly ColourHandle[] = ["stone", "sand", "espresso"];

/** The options a page offers: only values its products have. */
export function filterOptionsFor(
  items: readonly CollectionItem[],
  allPrices: readonly PriceRange[],
  sizeRun: readonly EuSize[],
): FilterOptions {
  const colourNames = new Map<ColourHandle, ColourName>();
  for (const item of items) {
    for (const colour of item.card.colours) colourNames.set(colour.handle, colour.name);
  }
  return {
    colours: COLOUR_ORDER.filter((handle) => colourNames.has(handle)).map((handle) => ({
      handle,
      name: colourNames.get(handle)!,
    })),
    sizes: sizeRun.filter((size) => items.some((item) => item.sizes.includes(size))),
    prices: allPrices.filter((range) => items.some((item) => inRange(item.price, range))),
  };
}

/**
 * Size rule: a product matches a size when at least one variant in that size
 * is for sale, in a selected colour if a colour filter is on (any colour
 * otherwise).
 */
function sizeForSale(item: CollectionItem, state: FilterState): boolean {
  const colours = state.colours.length ? state.colours.filter((colour) => item.colours.includes(colour)) : item.colours;
  return colours.some((colour) => state.sizes.some((size) => item.sizesByColour[colour]?.includes(size)));
}

/** Filters, then sorts. Featured is the order the items arrive in; every sort is stable. */
export function applyFilters(items: readonly CollectionItem[], state: FilterState, options: FilterOptions): CollectionItem[] {
  const ranges = options.prices.filter((range) => state.prices.includes(range.id));
  const shown = items.filter(
    (item) =>
      (!state.colours.length || state.colours.some((colour) => item.colours.includes(colour))) &&
      (!state.sizes.length || sizeForSale(item, state)) &&
      (!ranges.length || ranges.some((range) => inRange(item.price, range))),
  );
  const order = new Map(items.map((item, index) => [item.card.handle, index]));
  const featured = (a: CollectionItem, b: CollectionItem) => order.get(a.card.handle)! - order.get(b.card.handle)!;
  const compare: Record<SortId, (a: CollectionItem, b: CollectionItem) => number> = {
    featured,
    "price-asc": (a, b) => a.price - b.price || featured(a, b),
    "price-desc": (a, b) => b.price - a.price || featured(a, b),
    newest: (a, b) => Number(b.isNew) - Number(a.isNew) || featured(a, b),
    name: (a, b) => a.card.title.localeCompare(b.card.title, "en") || featured(a, b),
  };
  return shown.sort(compare[state.sort]);
}

function pick<T extends string>(raw: string | null, allowed: readonly T[]): T[] {
  if (!raw) return [];
  const wanted = new Set(raw.split(",").map((value) => value.trim().toLowerCase()));
  return allowed.filter((value) => wanted.has(value));
}

/** Reads the state from a query string; anything unknown is ignored. */
export function parseFilterState(search: string, options: FilterOptions): FilterState {
  const params = new URLSearchParams(search);
  const sort = params.get(FILTER_PARAMS.sort);
  return {
    colours: pick(
      params.get(FILTER_PARAMS.colour),
      options.colours.map((colour) => colour.handle),
    ),
    sizes: pick(params.get(FILTER_PARAMS.size), options.sizes),
    prices: pick(
      params.get(FILTER_PARAMS.price),
      options.prices.map((range) => range.id),
    ),
    sort: SORT_OPTIONS.some((option) => option.id === sort) ? (sort as SortId) : DEFAULT_FILTER_STATE.sort,
  };
}

/** Writes the state into a query string ("" when everything is default), keeping other parameters. */
export function serializeFilterState(state: FilterState, currentSearch = ""): string {
  // Filter parameters first, in a fixed order; any other parameters after them.
  const params = new URLSearchParams();
  const set = (name: string, values: readonly string[]) => {
    if (values.length) params.set(name, values.join(","));
  };
  set(FILTER_PARAMS.colour, state.colours);
  set(FILTER_PARAMS.size, state.sizes);
  set(FILTER_PARAMS.price, state.prices);
  set(FILTER_PARAMS.sort, state.sort === DEFAULT_FILTER_STATE.sort ? [] : [state.sort]);
  const own = new Set<string>(Object.values(FILTER_PARAMS));
  for (const [name, value] of new URLSearchParams(currentSearch)) {
    if (!own.has(name)) params.append(name, value);
  }
  // URLSearchParams encodes "," as %2C; keep the lists readable in the address bar.
  const query = params.toString().replace(/%2C/g, ",");
  return query ? `?${query}` : "";
}

export function sameFilterState(a: FilterState, b: FilterState): boolean {
  return serializeFilterState(a) === serializeFilterState(b);
}

export function activeFilterCount(state: FilterState): number {
  return state.colours.length + state.sizes.length + state.prices.length;
}

export function withoutFilters(state: FilterState): FilterState {
  return { ...state, colours: [], sizes: [], prices: [] };
}

export type FilterGroup = "colours" | "sizes" | "prices";

export interface ActiveChip {
  group: FilterGroup;
  value: string;
  label: string;
}

/** One removable chip per active filter, in group then option order. */
export function activeChips(state: FilterState, options: FilterOptions): ActiveChip[] {
  return [
    ...options.colours
      .filter((colour) => state.colours.includes(colour.handle))
      .map((colour) => ({ group: "colours" as const, value: colour.handle, label: colour.name })),
    ...options.sizes
      .filter((size) => state.sizes.includes(size))
      .map((size) => ({ group: "sizes" as const, value: size, label: `EU ${size}` })),
    ...options.prices
      .filter((range) => state.prices.includes(range.id))
      .map((range) => ({ group: "prices" as const, value: range.id, label: range.label })),
  ];
}

/** Adds or removes one value from a group. */
export function toggleFilter(state: FilterState, group: FilterGroup, value: string): FilterState {
  const current = state[group] as readonly string[];
  const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
  return { ...state, [group]: next };
}

/**
 * The card image colour while a colour filter is on: the first selected colour
 * the product has, preferring one that has a selected size for sale.
 */
export function preferredColour(item: CollectionItem, state: FilterState, options: FilterOptions): ColourHandle | undefined {
  const selected = options.colours
    .map((colour) => colour.handle)
    .filter((colour) => state.colours.includes(colour) && item.colours.includes(colour));
  const inSize = selected.find((colour) => state.sizes.some((size) => item.sizesByColour[colour]?.includes(size)));
  return inSize ?? selected[0];
}

/** "1 shoe", "3 shoes". */
export function shoesLabel(count: number): string {
  return `${count} ${count === 1 ? "shoe" : "shoes"}`;
}
