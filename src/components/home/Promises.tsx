"use client";
/**
 * Promise strip (Phase 7b): one typographic row, no cards, no icons. Each
 * promise sits under its own hairline rule: a short label, one muted line and,
 * where a page covers it, a link.
 *
 * Motion (structural layer, once): when the row enters, the rules draw with
 * scaleX from the start edge, one after another, and the text of each item
 * fades up with the same stagger (revealOnce). Reduced motion or no
 * JavaScript: everything shows at once (the rules are only pre-drawn at 0
 * under html.js and no-preference, see the CSS). Links underline on hover
 * (feedback).
 */
import Link from "next/link";
import { useRef } from "react";
import type { StorePromise } from "@/data/store";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { motionScene, seconds } from "@/lib/motion";
import { REVEAL_TARGET } from "@/lib/motion-attributes";
import { revealOnce } from "@/lib/motion-reveal";
import { prefersReducedMotion } from "@/lib/reveal";
import { useGsapContext } from "@/lib/use-gsap-context";
import styles from "./Promises.module.css";

const DRAWN = "data-rules-drawn";

interface PromisesProps {
  items: readonly StorePromise[];
}

export function Promises({ items }: PromisesProps) {
  const listRef = useRef<HTMLUListElement>(null);

  useGsapContext<HTMLUListElement>(
    (_context, list) => {
      revealOnce(list, Array.from(list.querySelectorAll(`[${REVEAL_TARGET}]`)), { stagger: true });
      if (prefersReducedMotion()) {
        list.setAttribute(DRAWN, "");
        return;
      }
      const rules = list.querySelectorAll("[data-promise-rule]");
      gsap.set(rules, { scaleX: 0 });
      list.setAttribute(DRAWN, "");
      ScrollTrigger.create({
        trigger: list,
        start: motionScene.reveal.start,
        once: true,
        onEnter: () => {
          gsap.to(rules, {
            scaleX: 1,
            duration: seconds("--motion-duration-slow"),
            stagger: seconds("--motion-stagger"),
            onComplete: () => gsap.set(rules, { clearProps: "transform" }),
          });
        },
      });
    },
    [],
    listRef,
  );

  return (
    <section className={styles.section} aria-labelledby="promises-title">
      <div className="container">
        <h2 id="promises-title" className="visually-hidden">
          Store promises
        </h2>
        <ul ref={listRef} className={styles.list} data-promise-strip="">
          {items.map((item) => (
            <li key={item.id} className={styles.item} data-promise={item.id}>
              <span className={styles.rule} data-promise-rule="" aria-hidden="true" />
              <div className={styles.body} {...{ [REVEAL_TARGET]: "" }}>
                <h3 className={styles.title}>{item.title}</h3>
                <p className={styles.text}>{item.text}</p>
                {item.link ? (
                  <Link href={item.link.href} className={styles.link}>
                    {item.link.label}
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
