/**
 * /privacy (Phase 6a): a short, plain-language concept version. It describes
 * what the code really does: browser storage only (src/lib/storage.ts,
 * checkout-store.ts, reviews-store.ts), no requests with personal data, no
 * analytics, no cookies set by the site.
 */
import type { Metadata } from "next";
import { PageIntro } from "@/components/page/PageIntro";
import { CONCEPT_NOTICE } from "@/data/store";
import styles from "@/components/page/Page.module.css";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Privacy",
  description: "What the Halden concept store keeps on your device, what the search page address includes, and how to clear it.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className={`container ${styles.page}`}>
      <PageIntro title="Privacy" eyebrow="Concept store">
        <p>Short version: your bag, favourites and checkout details stay on your device, and nothing is ever submitted as an order. The search page address includes the words you search for.</p>
      </PageIntro>
      <div className={styles.prose}>
        <h2>What is collected</h2>
        <p>
          Nothing. Forms on this site (newsletter, contact, reviews, checkout) are checked in your browser, then stop there. No
          message, address or order is sent to a server, and no account exists.
        </p>

        <h2>What stays in your browser</h2>
        <p>To make the store work, a few things are kept on your own device:</p>
        <ul>
          <li>
            <strong>localStorage</strong> (until you clear it): your bag, your favourites and the shoes you viewed recently.
          </li>
          <li>
            <strong>sessionStorage</strong> (until you close the tab): checkout drafts and the concept order shown on the
            confirmation page, your recent searches, your &ldquo;Helpful&rdquo; votes and any sample reviews you write.
          </li>
        </ul>
        <p>These stay on your device. Clearing this site&rsquo;s data in your browser settings removes it all.</p>

        <h2>Search</h2>
        <p>
          Suggestions appear without sending what you type. If you open the search results page, your words are part of its web
          address, so the server receives them with the request. Halden does not store them.
        </p>

        <h2>Cookies and analytics</h2>
        <p>The site sets no cookies. There is no analytics, no tracking pixel and no advertising code.</p>

        <h2>Links to other sites</h2>
        <p>
          The social links in the footer lead to Ecom Elevate&rsquo;s accounts on third-party sites (Instagram, TikTok, X and
          YouTube), which have their own privacy policies.
        </p>

        <h2>Hosting</h2>
        <p>
          Like any website, the server that delivers these pages may keep short technical logs (such as the time of a request)
          under its own policy. Halden itself keeps nothing.
        </p>

        <p className={styles.small}>{CONCEPT_NOTICE}</p>
      </div>
    </div>
  );
}
