/**
 * /contact (Phase 6a): a working form that sends nothing
 * (src/components/contact/ContactForm.tsx). The brief gives no contact
 * details, so none are shown. Without JavaScript the form is hidden and a
 * calm line says why.
 */
import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { PageIntro } from "@/components/page/PageIntro";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import utility from "@/components/page/Utility.module.css";
import styles from "@/components/page/Page.module.css";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description: "A contact form for the Halden concept store. It works in your browser, and nothing is sent or stored.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className={`container ${styles.page}`}>
      <PageIntro title="Contact" eyebrow="Help">
        <p>
          Questions about sizing, care or an order would come here. This is a concept store, so the form works but nothing is
          sent: please do not enter real personal details.
        </p>
        <p>
          Many answers are already in the <Link href="/faq">FAQ</Link> and the <Link href="/size-guide">size guide</Link>.
        </p>
      </PageIntro>
      <div className={utility.contact}>
        <div data-js-only="">
          <ContactForm />
        </div>
        <noscript>
          <p>The contact form needs JavaScript. It would not send anything either way: this is a concept store.</p>
        </noscript>
      </div>
    </div>
  );
}
