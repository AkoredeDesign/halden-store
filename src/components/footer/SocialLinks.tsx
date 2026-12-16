/**
 * "Follow Ecom Elevate": four icon links to Ecom Elevate's own accounts
 * (src/data/social.ts), not Halden's. Simple line icons drawn here, in
 * currentColor; no icon library. Each link is a 44 px target and opens in a
 * new tab. Feedback layer: a small lift and full opacity on hover and focus
 * (Footer.module.css), none under reduced motion.
 */
import type { ReactNode } from "react";
import { SOCIAL_OWNER, socialLinks, type SocialNetwork } from "@/data/social";
import styles from "./Footer.module.css";

const icons: Record<SocialNetwork, ReactNode> = {
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.25" cy="6.75" r="0.75" fill="currentColor" stroke="none" />
    </>
  ),
  tiktok: <path d="M13.5 3.5v11a3.5 3.5 0 1 1-3.5-3.5M13.5 3.5c.4 2.6 2.2 4.4 5 4.6" />,
  x: <path d="M5 4.5l14 15M19 4.5l-14 15" />,
  youtube: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10.25 9.25v5.5l4.75-2.75z" fill="currentColor" />
    </>
  ),
};

export function SocialLinks() {
  return (
    <div className={styles.social}>
      <p id="footer-social-title" className={styles.socialTitle}>
        Follow {SOCIAL_OWNER}
      </p>
      <p className={styles.small}>The studio behind this concept store. Halden itself has no accounts.</p>
      <ul className={styles.socialList} aria-labelledby="footer-social-title">
        {socialLinks.map((item) => (
          <li key={item.network}>
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.label}
              className={styles.socialLink}
            >
              <svg
                className={styles.socialIcon}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                {icons[item.network]}
              </svg>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
