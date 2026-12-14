"use client";
/**
 * "Write a sample review" (Phase 5). Opens in place as an accordion (the
 * product page's accordion pattern: the panel's grid row goes from 0fr to 1fr,
 * the named height exception in MOTION.md, started only by the visitor). An
 * accordion keeps the form next to the list it adds to and needs no focus
 * trap, so it is simpler than a modal.
 *
 * NOTHING IS SENT ANYWHERE: no request, no cookie, no localStorage. A valid
 * review is stored in this tab's sessionStorage only (src/lib/reviews-store.ts),
 * shown at the top of the list with a "Your sample review" tag, and never
 * changes the averages or the sample data. The browser drops it when the tab
 * closes.
 *
 * Validation on submit, then live while typing; inline errors tied to their
 * fields (aria-describedby, aria-invalid); focus goes to the first error.
 */
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { EMPTY_REVIEW_DRAFT, firstError, REVIEW_LIMITS, validateReviewDraft, type ReviewDraft, type ReviewErrors, type ReviewField } from "@/lib/review-form";
import { FIT_NAMES, REVIEW_FITS } from "@/lib/reviews";
import { addOwnReview, ownReviewFor } from "@/lib/reviews-store";
import { ChevronDownIcon } from "@/components/product-page/icons";
import type { ColourHandle, EuSize, ProductHandle, ReviewRating } from "@/types";
import styles from "./ReviewForm.module.css";

export const REVIEW_FORM_NOTE =
  "This is a concept store. Reviews you write here are not saved or published. Please do not enter real personal details.";

interface ReviewFormProps {
  handle: ProductHandle;
  title: string;
  sizes: readonly EuSize[];
  /** Stored with the review for its shape only; own reviews show no colour. */
  colour: ColourHandle;
}

const STAR_VALUES: readonly ReviewRating[] = [1, 2, 3, 4, 5];
const STAR = "M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z";

function ErrorText({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={id} className={styles.error} data-field-error="">
      <span className="visually-hidden">Error: </span>
      {error}
    </p>
  );
}

function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={htmlFor}>
        {label}
      </label>
      {hint}
      {children}
    </div>
  );
}

export function ReviewForm({ handle, title, sizes, colour }: ReviewFormProps) {
  const uid = useId();
  const id = (field: ReviewField) => `${uid}-${field}`;
  const errorId = (field: ReviewField) => `${uid}-${field}-error`;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ReviewDraft>(EMPTY_REVIEW_DRAFT);
  const [errors, setErrors] = useState<ReviewErrors>({});
  const [tried, setTried] = useState(false);
  const [hover, setHover] = useState<ReviewRating | null>(null);
  const [done, setDone] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLParagraphElement>(null);

  const change = <K extends ReviewField>(field: K, value: ReviewDraft[K]) => {
    const next = { ...draft, [field]: value };
    setDraft(next);
    if (tried) setErrors(validateReviewDraft(next));
  };

  const focusField = (field: ReviewField) => {
    const form = formRef.current;
    if (!form) return;
    const target =
      field === "rating" || field === "fit"
        ? (form.querySelector<HTMLInputElement>(`input[name="${id(field)}"]:checked`) ??
          form.querySelector<HTMLInputElement>(`input[name="${id(field)}"]`))
        : form.querySelector<HTMLElement>(`#${CSS.escape(id(field))}`);
    target?.focus();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTried(true);
    const found = validateReviewDraft(draft);
    setErrors(found);
    const first = firstError(found);
    if (first) {
      focusField(first);
      return;
    }
    const { rating, fit, size } = draft;
    if (rating === null || fit === null || size === null) return;
    // Stored in this tab's sessionStorage only. Nothing is sent anywhere.
    addOwnReview(ownReviewFor(handle, { ...draft, rating, fit, size }, colour));
    setDraft(EMPTY_REVIEW_DRAFT);
    setErrors({});
    setTried(false);
    setOpen(false);
    setDone((count) => count + 1);
    requestAnimationFrame(() => doneRef.current?.focus());
  };

  const describedBy = (field: ReviewField, extra?: string) =>
    [extra, errors[field] ? errorId(field) : ""].filter(Boolean).join(" ") || undefined;

  const preview = hover ?? draft.rating ?? 0;

  return (
    <div className={styles.writer} data-js-only="" data-review-writer="">
      <h3 className={styles.heading}>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls={`${uid}-panel`}
          onClick={() => setOpen((value) => !value)}
          data-review-form-toggle=""
        >
          Write a sample review
          <span className={styles.icon} aria-hidden="true">
            <ChevronDownIcon />
          </span>
        </button>
      </h3>

      {done ? (
        <p ref={doneRef} key={done} className={styles.done} tabIndex={-1} role="status" data-review-done="">
          Thank you. Your sample review is at the top of the list, in this tab only. It was not sent or saved anywhere, and it does
          not change the average rating.
        </p>
      ) : null}

      <div id={`${uid}-panel`} className={styles.panel} data-open={open} data-review-form-panel="">
        <div className={styles.clip}>
          <form ref={formRef} className={styles.form} noValidate onSubmit={submit} aria-label={`Write a sample review of ${title}`}>
            <div className={styles.note} data-review-form-note="">
              <p>{REVIEW_FORM_NOTE}</p>
              <p>Your review shows at the top of the list in this tab only. It does not change the average rating.</p>
            </div>

            <fieldset className={styles.fieldset} data-invalid={Boolean(errors.rating)}>
              <legend className={styles.label}>Your rating</legend>
              <div className={styles.starInput} onPointerLeave={() => setHover(null)} data-star-input="">
                {STAR_VALUES.map((value) => (
                  <span key={value} className={styles.starOption}>
                    <input
                      type="radio"
                      className={styles.starRadio}
                      id={`${id("rating")}-${value}`}
                      name={id("rating")}
                      value={value}
                      checked={draft.rating === value}
                      onChange={() => change("rating", value)}
                      onFocus={() => setHover(null)}
                      aria-describedby={describedBy("rating")}
                    />
                    <label
                      htmlFor={`${id("rating")}-${value}`}
                      className={styles.starLabel}
                      data-filled={value <= preview}
                      onPointerEnter={() => setHover(value)}
                    >
                      <svg viewBox="0 0 24 24" className={styles.starShape} aria-hidden="true" focusable="false">
                        <path d={STAR} className={styles.starEmpty} />
                        <path d={STAR} className={styles.starFull} />
                      </svg>
                      <span className="visually-hidden">
                        {value} {value === 1 ? "star" : "stars"}
                      </span>
                    </label>
                  </span>
                ))}
                <span className={styles.starText} aria-hidden="true">
                  {preview ? `${preview} out of 5` : "Choose 1 to 5 stars"}
                </span>
              </div>
              <ErrorText id={errorId("rating")} error={errors.rating} />
            </fieldset>

            <fieldset className={styles.fieldset} data-invalid={Boolean(errors.fit)}>
              <legend className={styles.label}>How did it fit?</legend>
              <div className={styles.pills}>
                {REVIEW_FITS.map((fit) => (
                  <span key={fit} className={styles.pill}>
                    <input
                      type="radio"
                      id={`${id("fit")}-${fit}`}
                      name={id("fit")}
                      value={fit}
                      checked={draft.fit === fit}
                      onChange={() => change("fit", fit)}
                      aria-describedby={describedBy("fit")}
                    />
                    <label htmlFor={`${id("fit")}-${fit}`}>{FIT_NAMES[fit]}</label>
                  </span>
                ))}
              </div>
              <ErrorText id={errorId("fit")} error={errors.fit} />
            </fieldset>

            <Field label="Size bought (EU)" htmlFor={id("size")}>
              <select
                id={id("size")}
                className={`${styles.input} ${styles.select}`}
                value={draft.size ?? ""}
                onChange={(event) => change("size", (event.target.value || null) as EuSize | null)}
                aria-invalid={errors.size ? true : undefined}
                aria-describedby={describedBy("size")}
                data-invalid={Boolean(errors.size)}
              >
                <option value="">Choose a size</option>
                {sizes.map((size) => (
                  <option key={size} value={size}>
                    EU {size}
                  </option>
                ))}
              </select>
              <ErrorText id={errorId("size")} error={errors.size} />
            </Field>

            <Field label="Title" htmlFor={id("title")}>
              <input
                id={id("title")}
                className={styles.input}
                type="text"
                autoComplete="off"
                maxLength={REVIEW_LIMITS.titleMax}
                value={draft.title}
                onChange={(event) => change("title", event.target.value)}
                aria-invalid={errors.title ? true : undefined}
                aria-describedby={describedBy("title")}
                data-invalid={Boolean(errors.title)}
              />
              <ErrorText id={errorId("title")} error={errors.title} />
            </Field>

            <Field
              label="Review"
              htmlFor={id("body")}
              hint={
                <p id={`${id("body")}-hint`} className={styles.hint}>
                  Fit, comfort, suede care: what would help someone choosing. At least {REVIEW_LIMITS.bodyMin} characters.
                </p>
              }
            >
              <textarea
                id={id("body")}
                className={`${styles.input} ${styles.textarea}`}
                rows={5}
                maxLength={REVIEW_LIMITS.bodyMax}
                value={draft.body}
                onChange={(event) => change("body", event.target.value)}
                aria-invalid={errors.body ? true : undefined}
                aria-describedby={describedBy("body", `${id("body")}-hint`)}
                data-invalid={Boolean(errors.body)}
              />
              <ErrorText id={errorId("body")} error={errors.body} />
            </Field>

            <Field
              label="First name"
              htmlFor={id("name")}
              hint={
                <p id={`${id("name")}-hint`} className={styles.hint}>
                  Shown with your review in this tab. An invented name is fine.
                </p>
              }
            >
              <input
                id={id("name")}
                className={styles.input}
                type="text"
                autoComplete="off"
                maxLength={REVIEW_LIMITS.nameMax}
                value={draft.name}
                onChange={(event) => change("name", event.target.value)}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={describedBy("name", `${id("name")}-hint`)}
                data-invalid={Boolean(errors.name)}
              />
              <ErrorText id={errorId("name")} error={errors.name} />
            </Field>

            <button type="submit" className={styles.submit} data-review-submit="">
              Add sample review
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
