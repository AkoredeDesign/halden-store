/**
 * /care (Phase 6a): the suede care guide from src/data/care.ts (the same steps
 * as the product page Care section) plus cork footbed care. General care, not
 * tested on a real Halden material (PLACEHOLDERS.md).
 */
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { PageIntro } from "@/components/page/PageIntro";
import { RevealScope } from "@/components/page/RevealScope";
import { corkCare, suedeCareGuide } from "@/data/care";
import utility from "@/components/page/Utility.module.css";
import styles from "@/components/page/Page.module.css";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Care",
  description: "How to brush, protect, clean, dry and store suede shoes, and how to look after a cork footbed.",
  path: "/care",
});

const tips = [...suedeCareGuide, corkCare];

export default function CarePage() {
  return (
    <div className={`container ${styles.page}`}>
      <PageIntro title="Suede care" crumb="Care" eyebrow="Care guide">
        <p>Suede lasts well with a little care. Six plain habits: brush, protect, deal with spills, dry slowly, store well, and look after the cork.</p>
      </PageIntro>
      <RevealScope as="ol" className={utility.tips} data-care-tips="">
        {tips.map((tip, index) => (
          <li key={tip.title} className={utility.tip} data-reveal="" style={{ "--reveal-index": 0 } as CSSProperties}>
            <span className={utility.tipNumber} aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h2 className={utility.tipTitle}>{tip.title}</h2>
            <p>{tip.text}</p>
          </li>
        ))}
      </RevealScope>
      <section className={styles.section} aria-labelledby="care-kit-title">
        <div className={styles.note}>
          <h2 id="care-kit-title" className={styles.noteTitle}>
            What you need
          </h2>
          <p>A soft suede brush, a suede eraser, a suede protector spray, a clean dry cloth and shoe trees or plain paper.</p>
        </div>
      </section>
    </div>
  );
}
