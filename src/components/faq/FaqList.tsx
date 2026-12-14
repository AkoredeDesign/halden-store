"use client";
/**
 * FAQ accordion (feedback layer). Each question is an h2 holding a button with
 * aria-expanded and aria-controls (Enter and Space open and close it, Tab
 * moves between questions); the answer is a labelled region. Several can be
 * open at once; all start closed.
 *
 * Motion: the Phase 3 accordion pattern, reused as is (Accordions.module.css):
 * the panel's grid row goes from 0fr to 1fr in the base token, only when the
 * visitor presses a question. This height change is the one allowed exception
 * to "transform and opacity only" (MOTION.md). The chevron turns (transform).
 * Reduced motion: it opens at once. No JavaScript: closed panels are hidden
 * only under html.js, so every answer is readable.
 *
 * Load (structural): the questions rise once with the stagger token, CSS
 * keyframes under html.js only, the stagger capped at
 * motionScene.content.maxStaggerSteps so the list settles quickly.
 */
import { useState, type CSSProperties } from "react";
import { ChevronDownIcon } from "@/components/product-page/icons";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import type { FaqItem } from "@/data/faq";
import accordion from "@/components/product-page/Accordions.module.css";
import { motionScene } from "@/lib/motion";
import styles from "./Faq.module.css";

export function FaqList({ items }: { items: readonly FaqItem[] }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());

  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className={`${accordion.accordions} ${styles.list}`} data-faq="">
      {items.map((item, index) => {
        const expanded = open.has(item.id);
        const buttonId = `faq-${item.id}-button`;
        const panelId = `faq-${item.id}`;
        return (
          <div
            key={item.id}
            className={`${accordion.item} ${styles.item}`}
            style={{ "--faq-index": Math.min(index, motionScene.content.maxStaggerSteps) } as CSSProperties}
          >
            <h2 className={`${accordion.heading} ${styles.question}`}>
              <button
                id={buttonId}
                type="button"
                className={accordion.button}
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
              >
                {item.question}
                <span className={accordion.icon} data-js-only="">
                  <ChevronDownIcon />
                </span>
              </button>
            </h2>
            <div id={panelId} role="region" aria-labelledby={buttonId} className={accordion.panel} data-open={expanded}>
              <div className={accordion.clip}>
                <div className={accordion.content}>
                  {item.answer.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {item.link ? (
                    <p>
                      <Link href={item.link.href} className={styles.link}>
                        {item.link.label}
                      </Link>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
