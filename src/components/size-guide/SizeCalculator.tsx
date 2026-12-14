"use client";
/**
 * Foot-length calculator (feedback layer; MOTION.md, Phase 6a). Pure maths in
 * src/lib/size-calculator.ts. Nothing is stored or sent.
 *
 * - Unit as two radio pills (cm, in); the length as a decimal text field.
 * - "Find my size" (or Enter) shows the result: the EU size and a sentence,
 *   or a clear message when the input is empty, not a number, or outside the
 *   size run. The sentence is announced in a polite live region.
 * - The result box keeps its height, so a result never moves the page below.
 *   Each new result fades in and scales from 0.96 (base token, ease-out);
 *   reduced motion: it simply appears.
 * - Without JavaScript the form is hidden (data-js-only); the size chart
 *   below gives the same answer.
 */
import { useId, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { motionScene } from "@/lib/motion";
import { useAnnouncer } from "@/lib/use-announcer";
import { describeResult, suggestSize, type LengthUnit, type SizeResult } from "@/lib/size-calculator";
import styles from "./SizeGuide.module.css";

export function SizeCalculator() {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [unit, setUnit] = useState<LengthUnit>("cm");
  const [value, setValue] = useState("");
  const [result, setResult] = useState<{ value: SizeResult; unit: LengthUnit; key: number } | null>(null);
  const [message, announce] = useAnnouncer();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = suggestSize(value, unit);
    setResult((current) => ({ value: next, unit, key: (current?.key ?? 0) + 1 }));
    announce(describeResult(next, unit));
    if (next.kind !== "size") inputRef.current?.focus();
  };

  const isError = result !== null && result.value.kind !== "size";
  const errorId = `${id}-error`;

  return (
    <div className={styles.calculator} data-js-only="" data-size-calculator="">
      <form className={styles.calcForm} onSubmit={onSubmit} noValidate>
        <fieldset className={styles.units}>
          <legend className={styles.calcLabel}>Unit</legend>
          {(["cm", "in"] as const).map((option) => (
            <label key={option} className={styles.unit}>
              <input
                type="radio"
                name={`${id}-unit`}
                value={option}
                checked={unit === option}
                onChange={() => setUnit(option)}
                className={styles.unitInput}
              />
              <span>{option === "cm" ? "Centimetres" : "Inches"}</span>
            </label>
          ))}
        </fieldset>
        <div className={styles.calcField}>
          <label htmlFor={`${id}-length`} className={styles.calcLabel}>
            Foot length ({unit === "cm" ? "cm" : "inches"})
          </label>
          <div className={styles.calcRow}>
            <input
              ref={inputRef}
              id={`${id}-length`}
              name="foot-length"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              className={styles.calcInput}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              aria-invalid={isError ? true : undefined}
              aria-describedby={isError ? errorId : undefined}
              data-foot-length=""
            />
            <button type="submit" className={styles.calcButton}>
              Find my size
            </button>
          </div>
        </div>
      </form>

      <div className={styles.result} data-size-result="">
        {result ? (
          <div
            key={result.key}
            className={styles.resultInner}
            data-result-kind={result.value.kind}
            style={{ "--result-scale-from": motionScene.content.resultScaleFrom } as CSSProperties}
          >
            {result.value.kind === "size" ? (
              <p className={styles.resultSize} aria-hidden="true">
                EU {result.value.size.eu}
              </p>
            ) : null}
            <p id={isError ? errorId : undefined} className={styles.resultText}>
              {describeResult(result.value, result.unit)}
            </p>
          </div>
        ) : (
          <p className={styles.resultHint}>Your suggested EU size shows here.</p>
        )}
      </div>
      <p className="visually-hidden" role="status" aria-live="polite" data-size-announcer="">
        {message}
      </p>
    </div>
  );
}
