/**
 * "Why Halden" promises row, from the store rules in src/data/store.ts.
 * Reveals once with a stagger (structural layer).
 */
import type { PromiseIcon } from "@/data/store";
import { REVEAL_TARGET } from "@/lib/motion-attributes";
import { Reveal } from "@/lib/motion-reveal";
import styles from "./Promises.module.css";

const ICONS: Record<PromiseIcon, string> = {
  shipping: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM17 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z",
  returns: "M9 7 5 11l4 4M5 11h10a4 4 0 0 1 0 8h-3",
  exchange: "M7 4 4 7l3 3M4 7h13M17 14l3 3-3 3M20 17H7",
  care: "M7 3h10v6H7zM9 9v12h6V9M10 13h4",
};

interface PromisesProps {
  items: readonly { icon: PromiseIcon; title: string; text: string }[];
}

export function Promises({ items }: PromisesProps) {
  return (
    <section className={styles.section} aria-labelledby="promises-title">
      <div className="container">
        <h2 id="promises-title" className="visually-hidden">
          Store promises
        </h2>
        <Reveal as="ul" items stagger className={styles.list}>
          {items.map((item) => (
            <li key={item.icon} className={styles.item} {...{ [REVEAL_TARGET]: "" }}>
              <svg
                className={styles.icon}
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d={ICONS[item.icon]} />
              </svg>
              <h3 className={styles.title}>{item.title}</h3>
              <p className={styles.text}>{item.text}</p>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
