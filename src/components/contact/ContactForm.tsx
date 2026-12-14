"use client";
/**
 * Contact form. CONCEPT STORE: the form is checked in the browser and a calm
 * confirmation says that nothing was sent. NOTHING IS SENT AND NOTHING IS
 * STORED: no request, no localStorage, no sessionStorage, no cookie. What is
 * typed lives in React state only and is gone on reload.
 *
 * Validation on submit, then live as the visitor corrects a field. Each error
 * is tied to its control (aria-describedby, aria-invalid) and focus moves to
 * the first field with an error. After a valid submit, focus moves to the
 * confirmation heading. Field styles are the checkout's (Fields.module.css).
 */
import { useId, useRef, useState, type FormEvent } from "react";
import fields from "@/components/checkout/Fields.module.css";
import styles from "@/components/page/Utility.module.css";

export const CONTACT_TOPICS = ["Sizing and fit", "An order", "Returns and exchanges", "Suede care", "Something else"] as const;

type Field = "name" | "email" | "topic" | "message";
type Draft = Record<Field, string>;
type Errors = Partial<Record<Field, string>>;

const FIELDS: readonly Field[] = ["name", "email", "topic", "message"];
const EMPTY: Draft = { name: "", email: "", topic: "", message: "" };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MESSAGE_MIN = 10;

function validate(draft: Draft): Errors {
  const errors: Errors = {};
  if (!draft.name.trim()) errors.name = "Enter your name. An invented one is fine.";
  const email = draft.email.trim();
  if (!email) errors.email = "Enter your email address.";
  else if (!EMAIL.test(email)) errors.email = "Enter an email address in the right format, like name@example.com.";
  if (!draft.topic) errors.topic = "Choose a topic.";
  if (draft.message.trim().length < MESSAGE_MIN) errors.message = `Write at least ${MESSAGE_MIN} characters.`;
  return errors;
}

export function ContactForm() {
  const id = useId();
  const doneRef = useRef<HTMLHeadingElement>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [checked, setChecked] = useState(false);
  const [sentName, setSentName] = useState<string | null>(null);

  const fieldId = (field: Field) => `${id}-${field}`;

  const update = (field: Field, value: string) => {
    const next = { ...draft, [field]: value };
    setDraft(next);
    if (checked) setErrors(validate(next));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate(draft);
    setChecked(true);
    setErrors(found);
    const first = FIELDS.find((field) => found[field]);
    if (first) {
      document.getElementById(fieldId(first))?.focus();
      return;
    }
    setSentName(draft.name.trim());
    setDraft(EMPTY);
    setChecked(false);
    requestAnimationFrame(() => doneRef.current?.focus());
  };

  if (sentName !== null) {
    return (
      <div className={styles.done} data-contact-done="">
        <h2 ref={doneRef} tabIndex={-1} className={styles.doneTitle}>
          Thank you, {sentName}
        </h2>
        <p>
          Nothing was sent. This is a concept store, so your message was not delivered, stored or passed on, and it is gone
          from this page.
        </p>
        <button type="button" className={styles.again} onClick={() => setSentName(null)}>
          Write another message
        </button>
      </div>
    );
  }

  const describedBy = (field: Field) => (errors[field] ? `${fieldId(field)}-error` : undefined);
  const errorText = (field: Field) =>
    errors[field] ? (
      <p id={`${fieldId(field)}-error`} className={fields.error} data-field-error="">
        <span className="visually-hidden">Error: </span>
        {errors[field]}
      </p>
    ) : null;

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate data-contact-form="">
      <div className={fields.field} data-invalid={Boolean(errors.name)}>
        <label className={fields.label} htmlFor={fieldId("name")}>
          Name
        </label>
        <input
          id={fieldId("name")}
          name="name"
          className={fields.input}
          autoComplete="name"
          value={draft.name}
          required
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={describedBy("name")}
          onChange={(event) => update("name", event.target.value)}
        />
        {errorText("name")}
      </div>

      <div className={fields.field} data-invalid={Boolean(errors.email)}>
        <label className={fields.label} htmlFor={fieldId("email")}>
          Email
        </label>
        <input
          id={fieldId("email")}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          autoCapitalize="none"
          className={fields.input}
          value={draft.email}
          required
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy("email")}
          onChange={(event) => update("email", event.target.value)}
        />
        {errorText("email")}
      </div>

      <div className={fields.field} data-invalid={Boolean(errors.topic)}>
        <label className={fields.label} htmlFor={fieldId("topic")}>
          Topic
        </label>
        <select
          id={fieldId("topic")}
          name="topic"
          className={`${fields.input} ${fields.select}`}
          value={draft.topic}
          required
          aria-invalid={errors.topic ? true : undefined}
          aria-describedby={describedBy("topic")}
          onChange={(event) => update("topic", event.target.value)}
        >
          <option value="">Choose a topic</option>
          {CONTACT_TOPICS.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </select>
        {errorText("topic")}
      </div>

      <div className={fields.field} data-invalid={Boolean(errors.message)}>
        <label className={fields.label} htmlFor={fieldId("message")}>
          Message
        </label>
        <textarea
          id={fieldId("message")}
          name="message"
          className={`${fields.input} ${styles.textarea}`}
          value={draft.message}
          required
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={describedBy("message")}
          onChange={(event) => update("message", event.target.value)}
        />
        {errorText("message")}
      </div>

      <button type="submit" className={styles.submit}>
        Send message
      </button>
    </form>
  );
}
