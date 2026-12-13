"use client";
/**
 * Checkout form controls with accessible inline validation: a visible label,
 * an optional hint, and an error tied to the control with aria-describedby
 * and aria-invalid. The error summary lists every problem as a link to its
 * field. No card or payment fields exist anywhere in the checkout.
 */
import type { ChangeEvent, HTMLInputAutoCompleteAttribute, Ref } from "react";
import type { CheckoutField, FieldErrors } from "@/lib/checkout";
import styles from "./Fields.module.css";

export const fieldId = (field: CheckoutField) => `checkout-${field}`;

interface BaseProps {
  field: CheckoutField;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  autoComplete: HTMLInputAutoCompleteAttribute;
}

function describedBy(field: CheckoutField, hint?: string, error?: string) {
  const ids = [hint ? `${fieldId(field)}-hint` : "", error ? `${fieldId(field)}-error` : ""].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

function Label({ field, label, optional }: Pick<BaseProps, "field" | "label" | "optional">) {
  return (
    <label className={styles.label} htmlFor={fieldId(field)}>
      {label}
      {optional ? <span className={styles.optional}> (optional)</span> : null}
    </label>
  );
}

function Messages({ field, hint, error }: Pick<BaseProps, "field" | "hint" | "error">) {
  return (
    <>
      {hint ? (
        <p id={`${fieldId(field)}-hint`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${fieldId(field)}-error`} className={styles.error} data-field-error="">
          <span className="visually-hidden">Error: </span>
          {error}
        </p>
      ) : null}
    </>
  );
}

interface TextFieldProps extends BaseProps {
  type?: "text" | "email" | "tel";
  inputMode?: "text" | "email" | "tel";
  onChange: (field: CheckoutField, value: string) => void;
}

export function TextField({ field, label, value, error, hint, optional, autoComplete, type = "text", inputMode, onChange }: TextFieldProps) {
  return (
    <div className={styles.field} data-invalid={Boolean(error)}>
      <Label field={field} label={label} optional={optional} />
      <Messages field={field} hint={hint} />
      <input
        id={fieldId(field)}
        name={field}
        className={styles.input}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        spellCheck={type === "email" ? false : undefined}
        autoCapitalize={type === "email" ? "none" : undefined}
        value={value}
        required={!optional}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(field, hint, error)}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(field, event.target.value)}
      />
      <Messages field={field} error={error} />
    </div>
  );
}

interface SelectFieldProps extends BaseProps {
  options: readonly { value: string; label: string }[];
  onChange: (field: CheckoutField, value: string) => void;
}

export function SelectField({ field, label, value, error, hint, autoComplete, options, onChange }: SelectFieldProps) {
  return (
    <div className={styles.field} data-invalid={Boolean(error)}>
      <Label field={field} label={label} />
      <Messages field={field} hint={hint} />
      <select
        id={fieldId(field)}
        name={field}
        className={`${styles.input} ${styles.select}`}
        autoComplete={autoComplete}
        value={value}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(field, hint, error)}
        onChange={(event) => onChange(field, event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <Messages field={field} error={error} />
    </div>
  );
}

interface ErrorSummaryProps {
  errors: FieldErrors;
  order: readonly CheckoutField[];
  labels: Partial<Record<CheckoutField, string>>;
  ref?: Ref<HTMLDivElement>;
}

/** Lists every problem on the step, each a link that puts focus on its field. */
export function ErrorSummary({ errors, order, labels, ref }: ErrorSummaryProps) {
  const fields = order.filter((field) => errors[field]);
  if (!fields.length) return null;
  return (
    <div ref={ref} className={styles.summary} data-error-summary="" aria-labelledby="checkout-error-title" role="group">
      <h3 id="checkout-error-title" className={styles.summaryTitle}>
        {fields.length === 1 ? "Please check 1 field" : `Please check ${fields.length} fields`}
      </h3>
      <ul className={styles.summaryList}>
        {fields.map((field) => (
          <li key={field}>
            <a
              href={`#${fieldId(field)}`}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(fieldId(field))?.focus();
              }}
            >
              {labels[field]}: {errors[field]}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
