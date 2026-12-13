"use client";
/**
 * Checkout step indicator: three named steps, the current one marked with
 * aria-current="step", over a progress bar that fills with ease-out (scaleX,
 * slow token) as the visitor moves on, and fills from empty on load.
 * Reduced motion: the bar jumps.
 */
import { useEffect, useState, type CSSProperties } from "react";
import { CHECKOUT_STEPS, STEP_TITLES, type CheckoutStep } from "@/lib/checkout";
import styles from "./StepIndicator.module.css";

export function StepIndicator({ step }: { step: CheckoutStep }) {
  const index = CHECKOUT_STEPS.indexOf(step);
  const target = (index + 1) / CHECKOUT_STEPS.length;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(target));
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return (
    <nav className={styles.wrap} aria-label="Checkout steps" data-step-indicator="">
      <ol className={styles.steps}>
        {CHECKOUT_STEPS.map((item, i) => (
          <li
            key={item}
            className={styles.step}
            data-state={i < index ? "done" : i === index ? "current" : "next"}
            aria-current={i === index ? "step" : undefined}
          >
            <span className={styles.number} aria-hidden="true">
              {i + 1}
            </span>
            <span>
              <span className="visually-hidden">
                Step {i + 1} of {CHECKOUT_STEPS.length}:{" "}
              </span>
              {STEP_TITLES[item]}
              {i < index ? <span className="visually-hidden"> (done)</span> : null}
            </span>
          </li>
        ))}
      </ol>
      <div className={styles.track} aria-hidden="true">
        <span className={styles.fill} data-progress={target} style={{ "--progress": shown } as CSSProperties} />
      </div>
    </nav>
  );
}
