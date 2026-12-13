"use client";
/**
 * Concept checkout (Phase 4): Contact, Delivery, Review.
 *
 * NOTHING IS SENT ANYWHERE. There is no request, no payment step and no card
 * field of any kind. The details live in this tab's sessionStorage only
 * (src/lib/checkout-store.ts, never localStorage): a refresh keeps them, the
 * browser drops them when the tab closes, and placing the concept order clears
 * them. "Place concept order" saves a snapshot for the confirmation page in
 * the same sessionStorage, empties the bag and opens the confirmation.
 *
 * - The URL carries the step (?step=contact|delivery|review): moving on
 *   pushes a history entry, so the browser's Back returns to the last step.
 *   A step the details do not allow yet falls back to the furthest allowed one.
 * - Validation runs on "Continue": an error summary links to each problem,
 *   every field carries its own error (aria-invalid, aria-describedby), and
 *   focus moves to the first field with an error. After that first attempt,
 *   errors update as the visitor types.
 * - Steps change with a short slide and fade (transform and opacity, base
 *   token, ease-out); focus moves to the new step's heading. Reduced motion:
 *   no slide, no fade.
 * - Renders in the browser only (`use(browser())`): the bag and the details
 *   are in browser storage. The server HTML is CheckoutFallback.
 */
import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState, type FormEvent } from "react";
import { browser } from "react-dom";
import { OrderTotals } from "@/components/cart/OrderTotals";
import { useCart } from "@/components/cart/CartProvider";
import { PillLink } from "@/components/ui/PillLink";
import { fromCents, SHIPPING_METHODS, shippingCents, type CartItem, type ShippingMethod } from "@/lib/cart";
import { clearCart } from "@/lib/cart-store";
import {
  CHECKOUT_STEPS,
  COUNTRIES,
  countryName,
  furthestStep,
  isCheckoutStep,
  sampleOrderNumber,
  SHIPPING_LABELS,
  STEP_FIELDS,
  STEP_TITLES,
  validateStep,
  type CheckoutDetails,
  type CheckoutField,
  type CheckoutStep,
  type FieldErrors,
  type PlacedOrder,
} from "@/lib/checkout";
import { clearDraft, readDraft, writeDraft, writeOrder } from "@/lib/checkout-store";
import { formatPrice } from "@/lib/format";
import { CheckoutSummary } from "./CheckoutSummary";
import { ConceptNotes } from "./ConceptNotes";
import { ErrorSummary, fieldId, SelectField, TextField } from "./Fields";
import type { OrderLine } from "./OrderLines";
import { OrderLines } from "./OrderLines";
import { StepIndicator } from "./StepIndicator";
import styles from "./Checkout.module.css";

const LABELS: Record<CheckoutField, string> = {
  email: "Email",
  name: "Full name",
  address1: "Address line 1",
  address2: "Address line 2",
  city: "Town or city",
  region: "State, county or region",
  postcode: "Postcode or ZIP code",
  country: "Country",
  phone: "Phone",
};

const order = (step: CheckoutStep) => CHECKOUT_STEPS.indexOf(step);

function stepFromUrl(): CheckoutStep {
  const value = new URLSearchParams(window.location.search).get("step");
  return isCheckoutStep(value) ? value : "contact";
}

/** The requested step, or the furthest one the details allow if that is earlier. */
function allowed(requested: CheckoutStep, details: CheckoutDetails): CheckoutStep {
  const furthest = furthestStep(details);
  return order(requested) > order(furthest) ? furthest : requested;
}

function stepUrl(step: CheckoutStep) {
  return `${window.location.pathname}?step=${step}`;
}

function toOrderLine(item: CartItem): OrderLine {
  return {
    variantId: item.line.variantId,
    title: item.title,
    colourName: item.colourName,
    size: item.size,
    quantity: item.line.quantity,
    lineCents: item.lineCents,
    image: item.image,
  };
}

function shippingText(method: ShippingMethod, subtotalCents: number) {
  const cents = shippingCents(subtotalCents, method);
  return cents === 0 ? "Free" : formatPrice(fromCents(cents));
}

type FocusRequest = { id: string; at: number } | null;

export function CheckoutView() {
  use(browser("The bag and the checkout details are kept in this browser."));
  const router = useRouter();
  const [details, setDetails] = useState<CheckoutDetails>(readDraft);
  const [step, setStep] = useState<CheckoutStep>(() => allowed(stepFromUrl(), readDraft()));
  const [direction, setDirection] = useState<"forward" | "back" | "none">("none");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [focus, setFocus] = useState<FocusRequest>(null);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const { items, totals } = useCart(details.method);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  /** Steps pushed onto the history in this visit: Back can use history.back() while above 0. */
  const depth = useRef(0);
  const current = useRef({ step, details });

  useEffect(() => {
    current.current = { step, details };
  }, [step, details]);

  // sessionStorage only. Cleared when the order is placed and when the tab closes.
  useEffect(() => {
    if (!placed) writeDraft(details);
  }, [details, placed]);

  // The URL always names the step on show (replace: no extra history entry).
  useEffect(() => {
    if (stepFromUrl() !== current.current.step || !window.location.search.includes("step=")) {
      window.history.replaceState(window.history.state, "", stepUrl(current.current.step));
    }
  }, []);

  // Back and forward buttons.
  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname !== "/checkout") return;
      const previous = current.current.step;
      const requested = stepFromUrl();
      const next = allowed(requested, current.current.details);
      if (next !== requested) window.history.replaceState(window.history.state, "", stepUrl(next));
      if (next === previous) return;
      const back = order(next) < order(previous);
      depth.current = Math.max(0, depth.current + (back ? -1 : 1));
      setDirection(back ? "back" : "forward");
      setStep(next);
      setErrors({});
      setAttempted(false);
      setFocus({ id: "heading", at: performance.now() });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!focus) return;
    if (focus.id === "heading") headingRef.current?.focus();
    else document.getElementById(focus.id)?.focus();
  }, [focus]);

  const goTo = (next: CheckoutStep) => {
    setDirection(order(next) > order(step) ? "forward" : "back");
    setStep(next);
    setErrors({});
    setAttempted(false);
    window.history.pushState(null, "", stepUrl(next));
    depth.current += 1;
    setFocus({ id: "heading", at: performance.now() });
  };

  const goBack = () => {
    const previous = CHECKOUT_STEPS[order(step) - 1];
    if (!previous) return;
    if (depth.current > 0) {
      window.history.back(); // the popstate handler shows the step
      return;
    }
    setDirection("back");
    setStep(previous);
    setErrors({});
    setAttempted(false);
    window.history.replaceState(window.history.state, "", stepUrl(previous));
    setFocus({ id: "heading", at: performance.now() });
  };

  const change = (field: CheckoutField, value: string) => {
    const next = { ...details, [field]: value };
    setDetails(next);
    if (attempted && step !== "review") setErrors(validateStep(step, next));
  };

  const setMethod = (method: ShippingMethod) => setDetails((previous) => ({ ...previous, method }));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step === "review") return;
    const found = validateStep(step, details);
    const first = STEP_FIELDS[step].find((field) => found[field]);
    if (first) {
      setErrors(found);
      setAttempted(true);
      setFocus({ id: fieldId(first), at: performance.now() });
      return;
    }
    goTo(step === "contact" ? "delivery" : "review");
  };

  const available = items.filter((item) => item.available);
  const lines: readonly OrderLine[] = placed ? placed.lines : available.map(toOrderLine);
  const shown = placed ?? totals;
  const excludedCount = placed ? 0 : totals.count - totals.availableCount;

  const place = () => {
    // A snapshot for the confirmation page, kept in this tab's sessionStorage.
    // It is not sent anywhere: there is no order system and no payment.
    const snapshot: PlacedOrder = {
      number: sampleOrderNumber(),
      details,
      lines,
      subtotalCents: totals.subtotalCents,
      shippingCents: totals.shippingCents,
      totalCents: totals.totalCents,
    };
    writeOrder(snapshot);
    clearDraft();
    setPlaced(snapshot);
    clearCart();
    router.push("/checkout/confirmation");
  };

  if (!placed && totals.availableCount === 0) {
    return (
      <div className={styles.view} data-checkout="" data-checkout-empty="">
        <h1 className={styles.title}>Checkout</h1>
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>There is nothing to check out.</p>
          <p className={styles.muted}>Your bag is empty, or every pair in it is sold out.</p>
          <div className={styles.actions}>
            <PillLink href="/collections/all">Shop all shoes</PillLink>
            <PillLink href="/cart" variant="outline">
              View bag
            </PillLink>
          </div>
          <ConceptNotes />
        </div>
      </div>
    );
  }

  const shippingLabel = SHIPPING_LABELS[details.method];
  const back =
    step === "contact" ? null : (
      <button type="button" className={styles.back} onClick={goBack}>
        Back to {STEP_TITLES[CHECKOUT_STEPS[order(step) - 1]].toLowerCase()}
      </button>
    );

  return (
    <div className={styles.view} data-checkout="">
      <h1 className={styles.title}>Checkout</h1>
      <div className={styles.layout}>
        <div className={styles.side}>
          <CheckoutSummary lines={lines} totals={shown} shippingLabel={shippingLabel} excludedCount={excludedCount} />
        </div>

        <div className={styles.main}>
          <StepIndicator step={step} />

          <section
            key={step}
            className={styles.panel}
            data-direction={direction}
            data-checkout-step={step}
            aria-labelledby="checkout-step-title"
          >
            <h2 ref={headingRef} id="checkout-step-title" className={styles.stepTitle} tabIndex={-1}>
              {STEP_TITLES[step]}
            </h2>
            <ConceptNotes />

            {step === "contact" ? (
              <form className={styles.form} noValidate onSubmit={submit}>
                <ErrorSummary ref={summaryRef} errors={errors} order={STEP_FIELDS.contact} labels={LABELS} />
                <TextField
                  field="email"
                  label={LABELS.email}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  hint="Used only for the sample confirmation on this page. Nothing is sent."
                  value={details.email}
                  error={errors.email}
                  onChange={change}
                />
                <div className={styles.actions}>
                  <button type="submit" className={styles.primary}>
                    Continue to delivery
                  </button>
                  <PillLink href="/cart" variant="outline">
                    Back to bag
                  </PillLink>
                </div>
              </form>
            ) : null}

            {step === "delivery" ? (
              <form className={styles.form} noValidate onSubmit={submit}>
                <ErrorSummary ref={summaryRef} errors={errors} order={STEP_FIELDS.delivery} labels={LABELS} />
                <fieldset className={styles.fieldset}>
                  <legend className={styles.legend}>Delivery address</legend>
                  <TextField field="name" label={LABELS.name} autoComplete="name" value={details.name} error={errors.name} onChange={change} />
                  <TextField
                    field="address1"
                    label={LABELS.address1}
                    autoComplete="address-line1"
                    value={details.address1}
                    error={errors.address1}
                    onChange={change}
                  />
                  <TextField
                    field="address2"
                    label={LABELS.address2}
                    autoComplete="address-line2"
                    optional
                    value={details.address2}
                    error={errors.address2}
                    onChange={change}
                  />
                  <div className={styles.pair}>
                    <TextField
                      field="city"
                      label={LABELS.city}
                      autoComplete="address-level2"
                      value={details.city}
                      error={errors.city}
                      onChange={change}
                    />
                    <TextField
                      field="region"
                      label={LABELS.region}
                      autoComplete="address-level1"
                      optional
                      value={details.region}
                      error={errors.region}
                      onChange={change}
                    />
                  </div>
                  <div className={styles.pair}>
                    <TextField
                      field="postcode"
                      label={LABELS.postcode}
                      autoComplete="postal-code"
                      value={details.postcode}
                      error={errors.postcode}
                      onChange={change}
                    />
                    <SelectField
                      field="country"
                      label={LABELS.country}
                      autoComplete="country"
                      value={details.country}
                      error={errors.country}
                      options={COUNTRIES.map((country) => ({ value: country.code, label: country.name }))}
                      onChange={change}
                    />
                  </div>
                  <TextField
                    field="phone"
                    label={LABELS.phone}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    optional
                    hint="Only for delivery questions in a real shop. Here it goes nowhere."
                    value={details.phone}
                    error={errors.phone}
                    onChange={change}
                  />
                </fieldset>

                <fieldset className={styles.fieldset}>
                  <legend className={styles.legend}>Delivery method</legend>
                  <p className={styles.muted}>Sample rates. Nothing ships from this concept store.</p>
                  <div className={styles.methods}>
                    {SHIPPING_METHODS.map((method) => (
                      <label key={method} className={styles.method} data-method={method}>
                        <input
                          type="radio"
                          name="method"
                          value={method}
                          checked={details.method === method}
                          onChange={() => setMethod(method)}
                        />
                        <span className={styles.methodText}>
                          <span className={styles.methodName}>{SHIPPING_LABELS[method]} delivery</span>
                          <span className={styles.muted}>
                            {method === "standard" ? "Free on orders of $200 or more, otherwise $12." : "A flat $25."}
                          </span>
                        </span>
                        <span className={styles.methodPrice}>{shippingText(method, totals.subtotalCents)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className={styles.actions}>
                  <button type="submit" className={styles.primary}>
                    Continue to review
                  </button>
                  {back}
                </div>
              </form>
            ) : null}

            {step === "review" ? (
              <div className={styles.review}>
                <section className={styles.block} aria-labelledby="review-contact">
                  <div className={styles.blockHead}>
                    <h3 id="review-contact" className={styles.blockTitle}>
                      Contact
                    </h3>
                    <button type="button" className={styles.change} onClick={() => goTo("contact")}>
                      Change<span className="visually-hidden"> contact</span>
                    </button>
                  </div>
                  <p>{details.email}</p>
                </section>

                <section className={styles.block} aria-labelledby="review-address">
                  <div className={styles.blockHead}>
                    <h3 id="review-address" className={styles.blockTitle}>
                      Delivery address
                    </h3>
                    <button type="button" className={styles.change} onClick={() => goTo("delivery")}>
                      Change<span className="visually-hidden"> delivery address</span>
                    </button>
                  </div>
                  <address className={styles.address} data-review-address="">
                    {details.name}
                    <br />
                    {details.address1}
                    {details.address2 ? (
                      <>
                        <br />
                        {details.address2}
                      </>
                    ) : null}
                    <br />
                    {[details.city, details.region, details.postcode].filter(Boolean).join(", ")}
                    <br />
                    {countryName(details.country)}
                    {details.phone ? (
                      <>
                        <br />
                        {details.phone}
                      </>
                    ) : null}
                  </address>
                </section>

                <section className={styles.block} aria-labelledby="review-method">
                  <div className={styles.blockHead}>
                    <h3 id="review-method" className={styles.blockTitle}>
                      Delivery method
                    </h3>
                    <button type="button" className={styles.change} onClick={() => goTo("delivery")}>
                      Change<span className="visually-hidden"> delivery method</span>
                    </button>
                  </div>
                  <p>
                    {shippingLabel} delivery (sample): {shippingText(details.method, shown.subtotalCents)}
                  </p>
                </section>

                <section className={styles.block} aria-labelledby="review-order">
                  <h3 id="review-order" className={styles.blockTitle}>
                    Your order
                  </h3>
                  <OrderLines lines={lines} />
                  <OrderTotals totals={shown} shippingLabel={shippingLabel} />
                </section>

                <section className={styles.payment} aria-labelledby="review-payment" data-payment-note="">
                  <h3 id="review-payment" className={styles.blockTitle}>
                    Payment
                  </h3>
                  <p>
                    There is no payment step: this concept store takes no payment and asks for no card. Placing the
                    concept order empties your bag and shows a sample confirmation. Nothing is sent anywhere.
                  </p>
                </section>

                <div className={styles.actions}>
                  <button type="button" className={styles.primary} onClick={place} disabled={placed !== null}>
                    Place concept order
                  </button>
                  {back}
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}

/** Server HTML for /checkout: the heading, the notes, a reserved height, and the no-JavaScript message. */
export function CheckoutFallback() {
  return (
    <div className={styles.view}>
      <h1 className={styles.title}>Checkout</h1>
      <ConceptNotes />
      <noscript>
        <p className={styles.noscript}>
          Checkout needs JavaScript, because your bag is kept in this browser. Turn JavaScript on to continue.
        </p>
      </noscript>
    </div>
  );
}
