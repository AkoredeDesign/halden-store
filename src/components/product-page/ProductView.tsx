"use client";
/**
 * Product page (MOTION.md "Built in Phase 3").
 *
 * Layout: phones stack gallery, buy panel (breadcrumb, collection pill, name,
 * price, material, colour, size, add to bag) and details. From 1024 px two
 * columns: gallery and details on the left, the buy panel sticky on the right.
 *
 * Load motion (structural layer, CSS only, no GSAP): the gallery slides in and
 * the title, price and material rise with the stagger token, slow token,
 * ease-out. Only under html.js and no reduced-motion preference, so without
 * JavaScript or with reduced motion everything is in place from the start.
 * The gallery image is never faded (it is the LCP); it only moves.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { playAddFeedback } from "@/components/cart/fly-to-cart";
import { addToCart, cartStore, MAX_QUANTITY } from "@/lib/cart-store";
import { motionScene } from "@/lib/motion";
import { suedeCareGuide } from "@/data/care";
import type { CardProduct } from "@/lib/card-product";
import { listNames, type ProductView as View } from "@/lib/product-view";
import { prefersReducedMotion } from "@/lib/reveal";
import { ratingSummary } from "@/lib/reviews";
import { StarRating } from "@/components/reviews/Stars";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import type { ColourHandle, EuSize } from "@/types";
import { Accordions, type AccordionSection } from "./Accordions";
import { AddButton } from "./AddToBag";
import { ColourPicker } from "./ColourPicker";
import { FitScale } from "./FitScale";
import { Gallery } from "./Gallery";
import { SizeGuideDrawer } from "./SizeGuideDrawer";
import { CompleteTheLook, RecentlyViewed } from "./ProductRows";
import { StickyBuyBar } from "./StickyBuyBar";
import accordionStyles from "./Accordions.module.css";
import { isAvailable, SizePicker } from "./SizePicker";
import { useProductColour } from "./use-product-colour";
import { FavouriteButton } from "@/components/favourites/FavouriteButton";
import styles from "./ProductView.module.css";

interface ProductViewProps {
  view: View;
  /** The "complete the look" pairing. */
  paired: CardProduct;
  /** Every product as a card, for "Recently viewed". */
  cards: readonly CardProduct[];
}

function sectionsFor(view: View): AccordionSection[] {
  const sizes = `EU ${view.sizes[0]} to ${view.sizes[view.sizes.length - 1]}`;
  return [
    {
      id: "details",
      title: "Details",
      content: (
        <>
          <p>{view.description}</p>
          <ul>
            {view.details.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className={accordionStyles.muted}>
            In {listNames(view.colours.map((item) => item.name))}, sizes {sizes}. Fit: {view.fitNote}
          </p>
        </>
      ),
    },
    {
      id: "materials",
      title: "Materials",
      content: (
        <ul>
          {view.materials.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ),
    },
    {
      id: "care",
      title: "Care",
      content: (
        <>
          <p>Suede lasts when it is kept dry, brushed and protected.</p>
          {suedeCareGuide.map((step) => (
            <div key={step.title}>
              <h4>{step.title}</h4>
              <p>{step.text}</p>
            </div>
          ))}
          {view.careNote ? (
            <div>
              <h4>For this pair</h4>
              <p>{view.careNote}</p>
            </div>
          ) : null}
        </>
      ),
    },
    {
      id: "shipping",
      title: "Shipping and returns",
      content: (
        <ul>
          {view.shipping.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ),
    },
  ];
}

const INITIALLY_OPEN = ["details"] as const;

const rise = (index: number) => ({ "--rise-index": index }) as CSSProperties;

export function ProductView({ view, paired, cards }: ProductViewProps) {
  const collectionHref = `/collections/${view.collection.handle}`;
  const [colour, setColour] = useProductColour(view);
  const [size, setSize] = useState<EuSize | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [guideOpen, setGuideOpen] = useState(false);
  const [attention, setAttention] = useState(0);
  const [added, setAdded] = useState(false);
  const addedTimer = useRef(0);
  const guideButtonRef = useRef<HTMLButtonElement>(null);
  const sizePickerRef = useRef<HTMLDivElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const closeGuide = useCallback(() => setGuideOpen(false), []);

  // A trailing no-break space alternates, so the same message is read again.
  const announce = useCallback((text: string) => {
    setAnnouncement((previous) => (previous === text ? `${text}\u00a0` : text));
  }, []);

  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Marks the page as interactive (tests wait for it).
    rootRef.current?.setAttribute("data-product-ready", "");
    return () => window.clearTimeout(addedTimer.current);
  }, []);

  /** "Select a size": bring the picker into view, highlight it, say why, and put focus on a size. */
  const askForSize = () => {
    const picker = sizePickerRef.current;
    if (!picker) return;
    picker.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    picker.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus({ preventScroll: true });
    setAttention((count) => count + 1);
    announce("Choose a size to continue");
  };

  /** The gallery image on show (current slide, current colour): the one that flies to the bag. */
  const currentImage = (): HTMLImageElement | null => {
    const track = rootRef.current?.querySelector<HTMLElement>("[data-gallery-track]");
    if (!track) return null;
    const frames = track.querySelectorAll<HTMLElement>("[data-frame]");
    const slide = track.clientWidth ? Math.round(track.scrollLeft / track.clientWidth) : 0;
    const frame = frames[Math.min(Math.max(slide, 0), frames.length - 1)];
    return frame?.querySelector<HTMLImageElement>(`img[data-colour-layer="${colour}"]`) ?? null;
  };

  const buy = (button: HTMLButtonElement) => {
    if (!size) {
      askForSize();
      return;
    }
    const variant = view.variants.find((item) => item.colour === colour && item.size === size && item.available);
    if (!variant) return;
    const before = cartStore.get().find((line) => line.variantId === variant.id)?.quantity ?? 0;
    // The pair goes into the bag first; the flight and the drawer follow and never hold it up.
    const quantity = addToCart({ variantId: variant.id, handle: view.handle, colour, size, unitPrice: view.priceMoney });
    const name = view.colours.find((item) => item.handle === colour)?.name ?? colour;
    announce(
      quantity === before
        ? `The bag holds up to ${MAX_QUANTITY} of each pair. ${view.title}, ${name}, EU ${size} is already at ${MAX_QUANTITY}.`
        : `Added to bag: ${view.title}, ${name}, EU ${size}.`,
    );
    setAdded(true);
    window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => setAdded(false), motionScene.product.addedHoldMs);
    void playAddFeedback({ image: currentImage(), button });
  };

  const rating = ratingSummary(view.reviews);

  /** The rating under the title scrolls to the reviews and puts focus on their heading. */
  const goToReviews = (event: MouseEvent<HTMLAnchorElement>) => {
    const heading = document.getElementById("reviews-heading");
    if (!heading || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    heading.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    heading.focus({ preventScroll: true });
  };

  const changeColour = (next: ColourHandle) => {
    setColour(next);
    if (size && !isAvailable(view.variants, next, size)) {
      const name = view.colours.find((item) => item.handle === next)?.name ?? next;
      setSize(null);
      announce(`EU ${size} is sold out in ${name}. Choose another size.`);
    }
  };

  return (
    <div ref={rootRef} className={styles.page}>
      <div className={`container ${styles.layout}`}>
        <div className={styles.gallery}>
          <Gallery title={view.title} colours={view.colours} colour={colour} />
        </div>

        <div className={styles.buy}>
          <div className={styles.buyInner}>
            <nav aria-label="Breadcrumb">
              <ol className={styles.crumbs}>
                <li>
                  <Link href="/" className={`${styles.crumbLink} ${styles.crumbHome}`}>
                    Home
                  </Link>
                </li>
                <li>
                  <Link href={collectionHref} className={`${styles.crumbLink} ${styles.crumbCollection}`}>
                    {view.collection.title}
                  </Link>
                </li>
                <li>
                  <span aria-current="page" className={styles.crumbCurrent}>
                    {view.title}
                  </span>
                </li>
              </ol>
            </nav>

            <Link href={collectionHref} className={styles.collectionPill}>
              {view.collection.title} collection
            </Link>

            <h1 className={`${styles.title} ${styles.rise}`} style={rise(0)}>
              {view.title}
            </h1>
            <a href="#reviews" className={`${styles.ratingLink} ${styles.rise}`} style={rise(0)} onClick={goToReviews} data-rating-link="">
              <StarRating
                summary={rating}
                size="md"
                textClassName={styles.ratingText}
                text={`${rating.average.toFixed(1)} · ${rating.count} sample reviews`}
              />
            </a>
            <p className={`${styles.price} ${styles.rise}`} style={rise(1)}>
              {view.price}
            </p>
            <p className={`${styles.material} ${styles.rise}`} style={rise(2)}>
              {view.tagline}
            </p>

            <div className={styles.controls}>
              <ColourPicker handle={view.handle} colours={view.colours} colour={colour} onChange={changeColour} />
              <SizePicker
              ref={sizePickerRef}
              sizes={view.sizes}
              variants={view.variants}
              colour={colour}
              size={size}
              onChange={setSize}
              sizeChart={view.sizeChart}
              fitNote={view.fitNote}
              attention={attention}
              guideOpen={guideOpen}
              guideButtonRef={guideButtonRef}
              onOpenGuide={() => setGuideOpen(true)}
            />
              <FitScale fit={view.fit} fitNote={view.fitNote} />
              <div className={styles.purchase} data-js-only="">
                <AddButton ref={addButtonRef} hasSize={size !== null} added={added} onPress={buy} />
                <Link href="/cart" className={styles.viewBag}>
                  View bag
                </Link>
                <FavouriteButton handle={view.handle} title={view.title} colour={colour} withLabel />
              </div>
            </div>
          </div>
        </div>

        <section className={styles.info} aria-labelledby="product-details">
          <h2 id="product-details" className="visually-hidden">
            Product details
          </h2>
          <Accordions sections={sectionsFor(view)} initiallyOpen={INITIALLY_OPEN} />
        </section>
      </div>

      <ReviewsSection handle={view.handle} title={view.title} reviews={view.reviews} colours={view.colours} sizes={view.sizes} />

      <div className="container">
        <CompleteTheLook card={paired} />
        <RecentlyViewed current={view.handle} cards={cards} />
      </div>

      <p className="visually-hidden" role="status" data-product-status="">
        {announcement}
      </p>
      <StickyBuyBar
        targetRef={addButtonRef}
        title={view.title}
        colourName={view.colours.find((item) => item.handle === colour)?.name ?? view.colours[0].name}
        sizeLabel={size ? `EU ${size}` : null}
        price={view.price}
        added={added}
        onPress={buy}
      />
      <SizeGuideDrawer open={guideOpen} onClose={closeGuide} returnFocusRef={guideButtonRef} view={view} size={size} />
    </div>
  );
}
