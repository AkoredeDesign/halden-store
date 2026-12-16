/**
 * Site footer: link columns (Shop, Help, Company), newsletter (nothing sent or
 * stored), Ecom Elevate's social links, the visible concept-store notice, and
 * the giant HALDEN wordmark.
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
        <NewsletterForm />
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
        <SocialLinks />
        <p className={styles.notice}>{CONCEPT_NOTICE}</p>
        <p className={styles.small}>Halden is an invented brand. All names, products and reviews are samples.</p>
      </div>
      <FooterWordmark />
    </footer>
  );
}
