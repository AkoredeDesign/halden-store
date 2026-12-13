"use client";
/**
 * Details, Materials, Care, Shipping and returns (feedback layer).
 *
 * - Each heading holds a button with aria-expanded and aria-controls; the
 *   panel is a labelled region. Several can be open at once; Details starts open.
 * - Height animation: the one allowed exception to the transform-and-opacity
 *   rule (MOTION.md, Phase 3). The panel's grid row goes from 0fr to 1fr in the
 *   base token, only when the visitor presses a heading (never on load or
 *   scroll); a user-started change does not count as layout shift. Reduced
 *   motion: it opens and closes at once.
 * - Closed panels are hidden only under html.js (CSS), so without JavaScript
 *   every panel is open and all the text is readable.
 */
import { useState, type ReactNode } from "react";
import { ChevronDownIcon } from "./icons";
import styles from "./Accordions.module.css";

export interface AccordionSection {
  id: string;
  title: string;
  content: ReactNode;
}

export function Accordions({ sections, initiallyOpen }: { sections: readonly AccordionSection[]; initiallyOpen: readonly string[] }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(initiallyOpen));

  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className={styles.accordions}>
      {sections.map((section) => {
        const expanded = open.has(section.id);
        const buttonId = `accordion-${section.id}-button`;
        const panelId = `accordion-${section.id}`;
        return (
          <div key={section.id} className={styles.item}>
            <h3 className={styles.heading}>
              <button
                id={buttonId}
                type="button"
                className={styles.button}
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => toggle(section.id)}
              >
                {section.title}
                <span className={styles.icon} data-js-only="">
                  <ChevronDownIcon />
                </span>
              </button>
            </h3>
            <div id={panelId} role="region" aria-labelledby={buttonId} className={styles.panel} data-open={expanded}>
              <div className={styles.clip}>
                <div className={styles.content}>{section.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
