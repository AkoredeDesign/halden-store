"use client";
/**
 * Site header (structural layer). No GSAP: a passive scroll listener and CSS
 * transitions, so every page gets it without loading the motion library.
 *
 * - Over the home hero it is transparent; after the hero it is solid oatmeal
 *   with a hairline border. Transparency needs html.js (no JS: always solid).
 * - Hides on scroll down and returns on scroll up (transform only).
 * - Reduced motion: a plain solid header that never hides (CSS and script).
 * - Phones: a menu button opens a full-height sand panel (MobileMenu).
 * - Feedback: after an add to bag the header comes back into view; the bag
 *   badge bounces once when the fly-to-cart flight lands (transform only;
 *   none under reduced motion). While the cart drawer is open or a flight is
 *   on its way (src/lib/cart-ui.ts) the header does not hide.
 * - Search (Phase 6b): a link to /search that opens the search overlay
 *   instead when script runs (modifier-clicks and no JavaScript use the page).
 * - Favourites (Phase 6b): a heart link to /favourites with a count badge
 *   (from 768 px; phones have it in the menu). The badge shows from 1 saved.
 * - The bag button opens the cart drawer (Phase 4). It stays a real link to
 *   /cart, so modifier-clicks, no JavaScript and the /cart page itself use it.
 */
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { bagHref, isCurrent, primaryNav } from "@/data/navigation";
import { onCartAdded, useCartCount } from "@/lib/cart-store";
import { isHeaderHeld, onBadgeBump, onCartUiChange, openCartDrawer, useCartDrawerOpen } from "@/lib/cart-ui";
import { prefersReducedMotion } from "@/lib/reveal";
import { openSearch, useSearchOpen } from "@/lib/search-ui";
import { loadSearchIndex } from "@/lib/search-data";
import { useFavouritesCount } from "@/lib/favourites-store";
import { BagIcon, HeartIcon, MenuIcon, SearchIcon } from "./icons";
import { MobileMenu } from "./MobileMenu";
import styles from "./Header.module.css";

export const HERO_SELECTOR = "[data-hero]";

export function Header() {
  const pathname = usePathname();
  const count = useCartCount();
  const drawerOpen = useCartDrawerOpen();
  const searchOpen = useSearchOpen();
  const favourites = useFavouritesCount();
  const favouritesLabel = `Favourites, ${favourites} saved`;
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const menuOpenRef = useRef(menuOpen);
  useEffect(() => {
    menuOpenRef.current = menuOpen;
    if (menuOpen) headerRef.current?.setAttribute("data-hidden", "false");
  }, [menuOpen]);

  // Over-hero and hide-on-scroll state, written straight to data attributes so
  // scrolling never re-renders React.
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const reduced = prefersReducedMotion();
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const height = header.offsetHeight;
      const hero = document.querySelector<HTMLElement>(HERO_SELECTOR);
      const heroBottom = hero ? hero.getBoundingClientRect().bottom + y : 0;
      header.setAttribute("data-over-hero", String(Boolean(hero) && y + height < heroBottom));
      if (!reduced && !menuOpenRef.current && !isHeaderHeld()) {
        if (y > lastY && y > height) header.setAttribute("data-hidden", "true");
        else if (y < lastY) header.setAttribute("data-hidden", "false");
      }
      lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);

  // Add to bag, an open drawer or a flight on its way: the header is shown.
  useEffect(() => {
    const show = () => headerRef.current?.setAttribute("data-hidden", "false");
    const offAdded = onCartAdded(show);
    const offUi = onCartUiChange(() => {
      if (isHeaderHeld()) show();
    });
    return () => {
      offAdded();
      offUi();
    };
  }, []);

  const onBagClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
    if (pathname === bagHref || modified) return;
    event.preventDefault();
    openCartDrawer(event.currentTarget);
  };

  // The badge bounces once per landing (restarted each time).
  useEffect(
    () =>
      onBadgeBump(() => {
        const badge = badgeRef.current;
        if (!badge || prefersReducedMotion()) return;
        badge.removeAttribute("data-bump");
        void badge.offsetWidth;
        badge.setAttribute("data-bump", "");
      }),
    [],
  );

  const onSearchClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
    if (modified) return;
    event.preventDefault();
    openSearch(event.currentTarget);
  };

  // Keyboard users tabbing into a hidden header bring it back.
  const onFocusCapture = () => headerRef.current?.setAttribute("data-hidden", "false");

  const bagLabel = `Bag, ${count} ${count === 1 ? "item" : "items"}`;

  return (
    <>
      <header
        ref={headerRef}
        className={styles.header}
        data-over-hero={pathname === "/" ? "true" : "false"}
        data-hidden="false"
        onFocusCapture={onFocusCapture}
      >
        <div className={styles.inner}>
          <Link href="/" className={styles.wordmark} aria-current={pathname === "/" ? "page" : undefined}>
            Halden
          </Link>

          <nav className={styles.nav} aria-label="Main">
            <ul className={styles.navList}>
              {primaryNav.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={styles.navLink}
                    aria-current={isCurrent(pathname, link.href) ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.actions}>
            <Link
              href="/search"
              // A plain click opens the overlay; /search is only the no-JS and new-tab route, so no prefetch on every page.
              prefetch={false}
              className={styles.iconButton}
              aria-label="Search"
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              onClick={onSearchClick}
              onPointerEnter={loadSearchIndex}
              onFocus={loadSearchIndex}
              data-search-opener=""
            >
              <SearchIcon />
            </Link>
            <Link
              href="/favourites"
              className={`${styles.iconButton} ${styles.favourites}`}
              aria-label={favouritesLabel}
              aria-current={isCurrent(pathname, "/favourites") ? "page" : undefined}
            >
              <HeartIcon />
              {favourites > 0 ? (
                <span className={styles.badge} aria-hidden="true" data-favourites-badge="">
                  {favourites}
                </span>
              ) : null}
            </Link>
            <Link
              href={bagHref}
              className={styles.iconButton}
              aria-label={bagLabel}
              aria-current={isCurrent(pathname, bagHref) ? "page" : undefined}
              aria-haspopup={pathname === bagHref ? undefined : "dialog"}
              aria-expanded={pathname === bagHref ? undefined : drawerOpen}
              data-cart-target=""
              onClick={onBagClick}
            >
              <BagIcon />
              <span
                ref={badgeRef}
                className={styles.badge}
                aria-hidden="true"
                data-cart-badge=""
                onAnimationEnd={(event) => event.currentTarget.removeAttribute("data-bump")}
              >
                {count}
              </span>
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              className={`${styles.iconButton} ${styles.menuButton}`}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <MenuIcon />
              <span className="visually-hidden">Menu</span>
            </button>
          </div>
        </div>
      </header>
      <MobileMenu
        open={menuOpen}
        pathname={pathname}
        bagLabel={bagLabel}
        favourites={favourites}
        returnFocusTo={menuButtonRef}
        onClose={closeMenu}
      />
    </>
  );
}
