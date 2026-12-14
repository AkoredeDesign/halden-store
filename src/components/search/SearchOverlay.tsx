"use client";
/**
 * Search overlay (Phase 6b). Full screen on phones, a centred panel up to
 * 720 px from 768 px. A modal dialog (focus trap, Escape, scroll lock, focus
 * back to the opener) holding an accessible combobox: a labelled input that
 * controls a listbox of products. Arrow keys move the highlight
 * (aria-activedescendant); Enter opens the highlighted product, or the
 * /search page for the query. Client-side search over the product data
 * (src/lib/search.ts), debounced. The product index is fetched once, on first
 * need (src/lib/search-data.ts), not carried in every page; the query itself
 * is never sent anywhere. Until it arrives a short line says so; if it fails,
 * Enter still opens the /search page, which searches on the server.
 *
 * Empty query: recent searches (sessionStorage, at most 5, with Clear), the
 * three collections and four products to start with. No results: a calm
 * message and the collections. "/" opens it when focus is not in a field.
 *
 * Motion (feedback layer, CSS): the overlay fades in and the panel slides
 * down a little; results enter with a short stagger capped at 6; matches are
 * marked. Reduced motion: the overlay fades only.
 */
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { StarRating } from "@/components/reviews/Stars";
import { CloseIcon } from "@/components/header/icons";
import { highlightParts, normaliseQuery, searchHref, searchProducts, SEARCH_DEBOUNCE, SEARCH_OVERLAY_LIMIT, startItems } from "@/lib/search";
import {
  clearRecentSearches,
  closeSearch,
  openSearch,
  readRecentSearches,
  rememberSearch,
  searchOpener,
  useSearchOpen,
} from "@/lib/search-ui";
import { loadSearchIndex, useSearchIndex } from "@/lib/search-data";
import { useModal } from "@/lib/use-modal";
import styles from "./SearchOverlay.module.css";

export interface SearchCollectionLink {
  handle: string;
  title: string;
}

interface SearchOverlayProps {
  collections: readonly SearchCollectionLink[];
}

/** True when the key press happens inside a field, where "/" is a character. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
}

export function Highlight({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightParts(text, query).map((part, i) =>
        part.match ? (
          <mark key={i} className={styles.mark} data-search-match="">
            {part.text}
          </mark>
        ) : (
          part.text
        ),
      )}
    </>
  );
}

export function SearchOverlay({ collections }: SearchOverlayProps) {
  const open = useSearchOpen();
  const { status: indexStatus, items: index } = useSearchIndex();
  const router = useRouter();
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnRef = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);
  const listId = useId();
  const optionId = (handle: string) => `${listId}-${handle}`;

  const close = useCallback(() => closeSearch(), []);

  useEffect(() => {
    if (!open) return;
    loadSearchIndex();
    returnRef.current = searchOpener();
    // Each opening starts fresh: an empty query, and recent searches read from sessionStorage.
    /* eslint-disable react-hooks/set-state-in-effect -- resetting and syncing from storage on open */
    setQuery("");
    setDebounced("");
    setActive(-1);
    setRecent(readRecentSearches());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [open]);

  useModal({ open, panelRef, initialFocusRef: inputRef, returnFocusRef: returnRef, onClose: close });

  // A new page (a result or a link was followed) closes the overlay.
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current !== pathname) closeSearch();
    lastPath.current = pathname;
  }, [pathname]);

  // "/" opens search from anywhere but a field.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      event.preventDefault();
      openSearch(document.activeElement instanceof HTMLElement ? document.activeElement : null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Debounce: search after a short pause in typing.
  useEffect(() => {
    const next = normaliseQuery(query);
    if (next === debounced) return;
    const timer = window.setTimeout(() => {
      setDebounced(next);
      setActive(-1);
    }, SEARCH_DEBOUNCE);
    return () => window.clearTimeout(timer);
  }, [query, debounced]);

  const results = useMemo(() => (debounced ? searchProducts(index, debounced) : []), [index, debounced]);
  const shown = debounced ? results.slice(0, SEARCH_OVERLAY_LIMIT) : startItems(index);
  const noResults = indexStatus === "ready" && Boolean(debounced) && results.length === 0;

  const go = (href: string) => {
    if (debounced) setRecent(rememberSearch(debounced));
    closeSearch();
    router.push(href);
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!shown.length) return;
      event.preventDefault();
      const last = shown.length - 1;
      setActive((current) =>
        event.key === "ArrowDown" ? (current >= last ? 0 : current + 1) : current <= 0 ? last : current - 1,
      );
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const highlighted = shown[active];
      if (highlighted) go(highlighted.href);
      else if (normaliseQuery(query)) {
        setRecent(rememberSearch(normaliseQuery(query)));
        closeSearch();
        router.push(searchHref(query));
      }
    }
  };

  const activeItem = active >= 0 ? shown[active] : undefined;

  return (
    <div className={styles.root} data-open={open} inert={!open} data-search-overlay="" data-search-index={indexStatus}>
      <div className={styles.backdrop} onClick={close} aria-hidden="true" />
      <div ref={panelRef} className={styles.panel} role="dialog" aria-modal="true" aria-labelledby={`${listId}-label`}>
        <div className={styles.bar}>
          <label id={`${listId}-label`} htmlFor={`${listId}-input`} className={styles.label}>
            Search the shoes
          </label>
          <button type="button" className={styles.close} onClick={close}>
            <CloseIcon />
            <span className="visually-hidden">Close search</span>
          </button>
          <div className={styles.field}>
            <svg className={styles.icon} width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="m16 16 4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              ref={inputRef}
              id={`${listId}-input`}
              className={styles.input}
              type="search"
              role="combobox"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
              placeholder="Name, colour or material"
              aria-autocomplete="list"
              aria-expanded={shown.length > 0}
              aria-controls={`${listId}-list`}
              aria-activedescendant={activeItem ? optionId(activeItem.handle) : undefined}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onInputKeyDown}
              data-search-input=""
            />
          </div>
        </div>

        <div className={styles.body}>
          <p className="visually-hidden" role="status">
            {debounced && indexStatus === "ready" ? `${results.length} ${results.length === 1 ? "shoe" : "shoes"} found` : ""}
          </p>

          {open && (indexStatus === "loading" || indexStatus === "error") ? (
            <p className={styles.emptyText} data-search-loading="">
              {indexStatus === "loading" ? "Loading the shoes." : "The shoes could not be loaded here. Press Enter to search on the search page."}
            </p>
          ) : null}

          {!debounced && recent.length > 0 ? (
            <section className={styles.group} aria-labelledby={`${listId}-recent`}>
              <div className={styles.groupHead}>
                <h2 id={`${listId}-recent`} className={styles.groupTitle}>
                  Recent searches
                </h2>
                <button
                  type="button"
                  className={styles.textButton}
                  onClick={() => {
                    clearRecentSearches();
                    setRecent([]);
                    inputRef.current?.focus();
                  }}
                >
                  Clear
                </button>
              </div>
              <ul className={styles.chips} data-recent-searches="">
                {recent.map((item) => (
                  <li key={item}>
                    <button
                      type="button"
                      className={styles.chip}
                      onClick={() => {
                        setQuery(item);
                        inputRef.current?.focus();
                      }}
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {noResults ? (
            <div className={styles.empty} data-search-empty="">
              <p className={styles.emptyTitle}>No shoes match “{debounced}”.</p>
              <p className={styles.emptyText}>Try a name, a colour such as sand, or a material such as cork. Or browse a collection:</p>
            </div>
          ) : null}

          {!debounced || noResults ? (
            <nav className={styles.group} aria-label="Collections">
              <ul className={styles.chips}>
                {collections.map((collection) => (
                  <li key={collection.handle}>
                    <Link href={`/collections/${collection.handle}`} className={styles.chip} onClick={close}>
                      {collection.title}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/collections/all" className={styles.chip} onClick={close}>
                    All shoes
                  </Link>
                </li>
              </ul>
            </nav>
          ) : null}

          {shown.length > 0 ? (
            <div className={styles.group}>
              <h2 id={`${listId}-list-title`} className={styles.groupTitle}>
                {debounced ? "Results" : "A few to start with"}
              </h2>
              <ul
                key={debounced}
                id={`${listId}-list`}
                className={styles.list}
                role="listbox"
                aria-labelledby={`${listId}-list-title`}
                data-search-results=""
              >
                {shown.map((item, i) => (
                  <li
                    key={item.handle}
                    id={optionId(item.handle)}
                    className={styles.option}
                    role="option"
                    aria-selected={i === active}
                    data-search-option={item.handle}
                    style={{ "--i": i } as CSSProperties}
                    onPointerMove={() => setActive(i)}
                    onClick={() => go(item.href)}
                  >
                    <span className={styles.thumb}>
                      <Image src={item.image.src} alt="" width={item.image.width} height={item.image.height} sizes="56px" />
                    </span>
                    <span className={styles.text}>
                      <span className={styles.name}>
                        <Highlight text={item.title} query={debounced} />
                      </span>
                      <span className={styles.meta}>
                        <Highlight text={item.collection} query={debounced} /> · <Highlight text={item.tagline} query={debounced} />
                      </span>
                      <span className={styles.rating}>
                        <StarRating summary={item.rating} />
                      </span>
                    </span>
                    <span className={styles.price}>{item.price}</span>
                  </li>
                ))}
              </ul>
              {debounced && results.length > 0 ? (
                <Link
                  href={searchHref(debounced)}
                  className={styles.all}
                  onClick={() => {
                    setRecent(rememberSearch(debounced));
                    close();
                  }}
                >
                  See all {results.length} {results.length === 1 ? "result" : "results"}
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
