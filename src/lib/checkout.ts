/**
 * Concept checkout (Phase 4): steps, the details form, validation and the
 * placed-order snapshot. No browser APIs here (storage is in
 * src/lib/checkout-store.ts), so tests can import it.
 *
 * Nothing is sent anywhere: there is no request, no payment field and no
 * order system. The details live in this tab's sessionStorage only.
 */
import type { ShippingMethod } from "./cart";

export const CHECKOUT_STEPS = ["contact", "delivery", "review"] as const;
export type CheckoutStep = (typeof CHECKOUT_STEPS)[number];

export const STEP_TITLES: Record<CheckoutStep, string> = {
  contact: "Contact",
  delivery: "Delivery",
  review: "Review",
};

export function isCheckoutStep(value: unknown): value is CheckoutStep {
  return typeof value === "string" && (CHECKOUT_STEPS as readonly string[]).includes(value);
}

export interface CheckoutDetails {
  email: string;
  name: string;
  address1: string;
  address2: string;
  city: string;
  region: string;
  postcode: string;
  /** ISO 3166-1 alpha-2 code from COUNTRIES. */
  country: string;
  phone: string;
  method: ShippingMethod;
}

export type CheckoutField = Exclude<keyof CheckoutDetails, "method">;

export const EMPTY_DETAILS: CheckoutDetails = {
  email: "",
  name: "",
  address1: "",
  address2: "",
  city: "",
  region: "",
  postcode: "",
  country: "US",
  phone: "",
  method: "standard",
};

/** Countries in the select (a short sample list; nothing ships). */
export const COUNTRIES: readonly { code: string; name: string }[] = [
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" },
  { code: "GB", name: "United Kingdom" },
  { code: "IE", name: "Ireland" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "NL", name: "Netherlands" },
  { code: "BE", name: "Belgium" },
  { code: "DK", name: "Denmark" },
  { code: "SE", name: "Sweden" },
  { code: "NO", name: "Norway" },
  { code: "IT", name: "Italy" },
  { code: "ES", name: "Spain" },
  { code: "AU", name: "Australia" },
  { code: "NZ", name: "New Zealand" },
  { code: "NG", name: "Nigeria" },
];

export function countryName(code: string): string {
  return COUNTRIES.find((country) => country.code === code)?.name ?? code;
}

export const SHIPPING_LABELS: Record<ShippingMethod, string> = {
  standard: "Standard",
  express: "Express",
};

/** Field order on each step: errors are listed, and focus goes, in this order. */
export const STEP_FIELDS: Record<Exclude<CheckoutStep, "review">, readonly CheckoutField[]> = {
  contact: ["email"],
  delivery: ["name", "address1", "address2", "city", "region", "postcode", "country", "phone"],
};

export type FieldErrors = Partial<Record<CheckoutField, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s().-]{6,}$/;

export function validateField(field: CheckoutField, details: CheckoutDetails): string | undefined {
  const value = details[field].trim();
  switch (field) {
    case "email":
      if (!value) return "Enter your email address.";
      if (!EMAIL.test(value)) return "Enter an email address in the right format, like name@example.com.";
      return undefined;
    case "name":
      return value ? undefined : "Enter your full name.";
    case "address1":
      return value ? undefined : "Enter the first line of the address.";
    case "city":
      return value ? undefined : "Enter a town or city.";
    case "postcode":
      return value ? undefined : "Enter a postcode or ZIP code.";
    case "country":
      return COUNTRIES.some((country) => country.code === value) ? undefined : "Choose a country.";
    case "phone":
      return !value || PHONE.test(value)
        ? undefined
        : "Enter a phone number using digits, spaces and an optional + at the start, or leave it empty.";
    default:
      return undefined;
  }
}

export function validateStep(step: Exclude<CheckoutStep, "review">, details: CheckoutDetails): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of STEP_FIELDS[step]) {
    const error = validateField(field, details);
    if (error) errors[field] = error;
  }
  return errors;
}

/** The furthest step the details allow: a later step in the URL falls back to this one. */
export function furthestStep(details: CheckoutDetails): CheckoutStep {
  if (Object.keys(validateStep("contact", details)).length) return "contact";
  if (Object.keys(validateStep("delivery", details)).length) return "delivery";
  return "review";
}

/** Keeps only known string fields (sessionStorage may hold anything). */
export function toDetails(value: unknown): CheckoutDetails {
  const details = { ...EMPTY_DETAILS };
  if (typeof value !== "object" || value === null) return details;
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(EMPTY_DETAILS) as (keyof CheckoutDetails)[]) {
    if (key === "method") continue;
    if (typeof record[key] === "string") details[key] = record[key] as string;
  }
  if (record.method === "standard" || record.method === "express") details.method = record.method;
  return details;
}

/** What the confirmation page shows: a snapshot taken when the concept order is placed. */
export interface PlacedOrder {
  /** A sample number, clearly labelled as such, e.g. HLD-SAMPLE-1042. */
  number: string;
  details: CheckoutDetails;
  lines: readonly {
    variantId: string;
    title: string;
    colourName: string;
    size: string;
    quantity: number;
    lineCents: number;
    image: { src: string; width: number; height: number };
  }[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
}

export const SAMPLE_ORDER_PREFIX = "HLD-SAMPLE-";

export function sampleOrderNumber(random: number = Math.random()): string {
  return `${SAMPLE_ORDER_PREFIX}${1000 + Math.floor(random * 9000)}`;
}

export function isPlacedOrder(value: unknown): value is PlacedOrder {
  if (typeof value !== "object" || value === null) return false;
  const order = value as PlacedOrder;
  return (
    typeof order.number === "string" &&
    order.number.startsWith(SAMPLE_ORDER_PREFIX) &&
    Array.isArray(order.lines) &&
    typeof order.totalCents === "number" &&
    typeof order.details === "object" &&
    order.details !== null
  );
}
