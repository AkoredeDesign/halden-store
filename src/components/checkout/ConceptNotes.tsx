/** The concept-store notes on every checkout step and the confirmation (exact wording from src/data/store.ts). */
import { CHECKOUT_NOTE, CONCEPT_NOTICE } from "@/data/store";
import styles from "./ConceptNotes.module.css";

export function ConceptNotes({ checkoutNote = true }: { checkoutNote?: boolean }) {
  return (
    <div className={styles.notes} data-concept-notes="">
      {checkoutNote ? <p data-checkout-note="">{CHECKOUT_NOTE}</p> : null}
      <p className={styles.notice} data-concept-notice="">
        {CONCEPT_NOTICE}
      </p>
    </div>
  );
}
