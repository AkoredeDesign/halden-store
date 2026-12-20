/**
 * /faq (Phase 6a): sizing, care, returns, shipping and the concept store, as
 * an accordion (src/components/faq/FaqList.tsx). Answers from src/data/faq.ts,
 * which reads the store rules from the data files.
 */
import type { Metadata } from "next";
import { FaqList } from "@/components/faq/FaqList";
import { PageIntro } from "@/components/page/PageIntro";
import { faqItems } from "@/data/faq";
import styles from "@/components/page/Page.module.css";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "FAQ",
  description: "Questions about sizing, suede care, returns, shipping and the Halden concept store, answered plainly.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <div className={`container ${styles.page}`}>
      <PageIntro title="Questions and answers" crumb="FAQ" eyebrow="FAQ">
        <p>Sizing, care, returns and shipping, and what it means that this is a concept store.</p>
      </PageIntro>
      <FaqList items={faqItems} />
    </div>
  );
}
