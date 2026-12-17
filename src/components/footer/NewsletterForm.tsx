"use client";
/**
 * Newsletter sign-up. CONCEPT STORE: the address is checked in the browser and
 * a thank-you is shown inline, but NOTHING IS SENT AND NOTHING IS STORED: no
 * request, no localStorage, no cookie. The thank-you says so too.
 */
import { useId, useRef, useState, type FormEvent } from "react";
import styles from "./Footer.module.css";

// Something@something.something, no spaces. The browser's type="email" check runs as well.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function NewsletterForm() {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = inputRef.current;
    if (!input) return;
    const value = input.value.trim();
    if (!value) {
      setError("Enter your email address.");
    } else if (!EMAIL_PATTERN.test(value) || !input.checkValidity()) {
      setError("Enter an email address like name@example.com.");
    } else {
      setError(null);
      setDone(true);
      return;
    }
    input.focus();
  };

  return (
    <div className={styles.newsletter}>
      <h2 className={styles.newsTitle}>Notes from Halden</h2>
      <p className={styles.newsText}>New colours and suede care notes, now and then.</p>
      <div role="status" className={styles.status}>
        {done ? "Thank you. This is a concept store, so nothing was sent and your email was not stored." : null}
      </div>
      {done ? null : (
        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <label htmlFor={`${id}-email`} className={styles.label}>
            Email
          </label>
          <div className={styles.field}>
            <input
              ref={inputRef}
              id={`${id}-email`}
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              className={styles.input}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              onInput={() => error && setError(null)}
            />
            <button type="submit" className={styles.submit}>
              Sign up
              <svg
                className={styles.submitArrow}
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" />
              </svg>
            </button>
          </div>
          {error ? (
            <p id={`${id}-error`} className={styles.error}>
              {error}
            </p>
          ) : null}
        </form>
      )}
    </div>
  );
}
