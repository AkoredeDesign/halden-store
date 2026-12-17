/**
 * Site footer: newsletter (nothing sent or stored) with Ecom Elevate's social
 * links under it in the left column, link columns (Shop, Help, Company) on the
 * right, one small concept-store line in the bottom bar, and the giant HALDEN
 * wordmark. Phones stack them in that order: newsletter, social, link columns.
 * A dark espresso panel. No GSAP is loaded from here.
 */
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { footerNav } from "@/data/navigation";
import { CONCEPT_NOTICE } from "@/data/store";
import { FooterWordmark } from "./FooterWordmark";
import { NewsletterForm } from "./NewsletterForm";
import { SocialLinks } from "./SocialLinks";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer} data-surface="dark">
      <div className={`container ${styles.top}`}>
        <div className={styles.lead}>
          <NewsletterForm />
          <SocialLinks />
        </div>
        <nav className={styles.columns} aria-label="Footer">
          {footerNav.map((column) => (
            <div key={column.title} className={styles.column}>
              <h2 className={styles.columnTitle}>{column.title}</h2>
              <ul className={styles.links}>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={styles.link}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className={`container ${styles.bottom}`}>
        <p className={styles.notice} data-footer-notice>
          {CONCEPT_NOTICE}
        </p>
      </div>
      <FooterWordmark />
    </footer>
  );
}
