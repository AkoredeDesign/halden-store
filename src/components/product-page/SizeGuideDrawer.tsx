"use client";
/**
 * Size guide (feedback layer): a drawer from the right from 768 px, a bottom
 * sheet on phones. Slides in with ease-out (transform) over a fading backdrop.
 * Modal dialog: focus moves to the close button, Tab stays inside, Escape
 * closes, the page cannot scroll, focus returns to "Size guide"
 * (src/lib/use-modal.ts). Reduced motion: it appears without sliding.
 *
 * Content: the EU, UK and US table (the chosen size marked), how to measure,
 * the collection's fit guide, a note that UK and US are approximate, and a
 * link to the full /size-guide page (Phase 6a).
 */
import { useRef, type RefObject } from "react";
import { CloseIcon } from "@/components/header/icons";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import type { ProductView } from "@/lib/product-view";
import { useModal } from "@/lib/use-modal";
import type { EuSize } from "@/types";
import styles from "./SizeGuideDrawer.module.css";

interface SizeGuideDrawerProps {
  open: boolean;
  onClose: () => void;
  returnFocusRef: RefObject<HTMLElement | null>;
  view: ProductView;
  size: EuSize | null;
}

export function SizeGuideDrawer({ open, onClose, returnFocusRef, view, size }: SizeGuideDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useModal({ open, panelRef, initialFocusRef: closeRef, returnFocusRef, onClose });

  return (
    <div className={styles.root} data-open={open} inert={!open} data-js-only="">
      <div className={styles.backdrop} onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        id="size-guide"
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
      >
        <div className={styles.head}>
          <h2 id="size-guide-title" className={styles.title}>
            Size guide
          </h2>
          <button ref={closeRef} type="button" className={styles.close} onClick={onClose}>
            <CloseIcon />
            <span className="visually-hidden">Close size guide</span>
          </button>
        </div>

        {/* Focusable, so keyboard users can scroll the guide (axe scrollable-region-focusable). */}
        <div className={styles.body} tabIndex={0} role="group" aria-labelledby="size-guide-title">
          <section className={styles.section} aria-labelledby="size-guide-chart">
            <h3 id="size-guide-chart" className={styles.subtitle}>
              Size chart
            </h3>
            <table className={styles.table}>
              <caption className="visually-hidden">EU sizes with UK and US equivalents (men&rsquo;s)</caption>
              <thead>
                <tr>
                  <th scope="col">EU</th>
                  <th scope="col">UK</th>
                  <th scope="col">US</th>
                </tr>
              </thead>
              <tbody>
                {view.sizeChart.map((row) => (
                  <tr key={row.eu} data-selected={row.eu === size}>
                    <th scope="row">
                      {row.eu}
                      {row.eu === size ? <span className="visually-hidden"> (selected)</span> : null}
                    </th>
                    <td>{row.uk}</td>
                    <td>{row.us}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={styles.note}>
              Halden sizes are EU. UK and US sizes are approximate equivalents, so measure your foot if you are unsure.
            </p>
          </section>

          <section className={styles.section} aria-labelledby="size-guide-measure">
            <h3 id="size-guide-measure" className={styles.subtitle}>
              How to measure
            </h3>
            <ol className={styles.steps}>
              <li>Stand on a sheet of paper in the evening, with your heel against a wall.</li>
              <li>Mark the tip of your longest toe.</li>
              <li>Measure from the wall to the mark. Do both feet and go by the longer one.</li>
              <li>Between two sizes? Follow the fit note for the style.</li>
            </ol>
          </section>

          <section className={styles.section} aria-labelledby="size-guide-fit">
            <h3 id="size-guide-fit" className={styles.subtitle}>
              Fit in the {view.collection.title} collection
            </h3>
            <p>{view.fitGuide.summary}</p>
            <ul className={styles.fitNotes}>
              {view.fitGuide.notes.map((note) => (
                <li key={note.handle} data-current={note.handle === view.handle}>
                  <span className={styles.fitName}>{note.title}</span> {note.fit}
                </li>
              ))}
            </ul>
          </section>

          <p className={styles.section}>
            <Link href="/size-guide" className={styles.fullGuide} data-full-size-guide="">
              Full size guide, with a size calculator
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
