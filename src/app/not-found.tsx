import type { Metadata } from "next";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: "Page not found · Halden",
};

export default function NotFound() {
  return (
    <div className={styles.wrap}>
      <p className={styles.code}>404</p>
      <h1 className={styles.title}>Page not found</h1>
      <p className={styles.text}>This page does not exist, or it has moved.</p>
      <Link className={styles.link} href="/">
        Go to the home page
      </Link>
    </div>
  );
}
