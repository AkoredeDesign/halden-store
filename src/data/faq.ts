/**
 * FAQ (Phase 6a): sizing, care, returns, shipping and the concept nature.
 * Store rules are read from src/data/store.ts and src/data/sizes.ts, never
 * hard-coded. First draft in the brief's voice (PLACEHOLDERS.md).
 */
import { formatPrice } from "@/lib/format";
import { euSizes } from "./sizes";
import {
  DELIVERY_ESTIMATES,
  EXPRESS_SHIPPING_RATE,
  FREE_SHIPPING_THRESHOLD,
  FREE_SIZE_EXCHANGE,
  RETURN_WINDOW_DAYS,
  STANDARD_SHIPPING_RATE,
} from "./store";

export interface FaqItem {
  id: string;
  question: string;
  answer: readonly string[];
  /** An internal page that answers more fully. */
  link?: { href: string; label: string };
}

const first = euSizes[0];
const last = euSizes[euSizes.length - 1];

export const faqItems: readonly FaqItem[] = [
  {
    id: "sizes",
    question: "Which sizes do the shoes come in?",
    answer: [`Every style comes in whole EU sizes, ${first} to ${last}. The size guide lists the UK and US equivalents, which are approximate.`],
    link: { href: "/size-guide", label: "Size guide" },
  },
  {
    id: "between-sizes",
    question: "What if I am between two sizes?",
    answer: [
      "Measure your longer foot and use the size calculator. Then read the fit note for the style: most are true to size, Merrow and Marlo suggest sizing up, and the unlined Soren suggests sizing down.",
    ],
    link: { href: "/size-guide#fit-notes", label: "Fit by shoe" },
  },
  {
    id: "exchange",
    question: "Can I exchange for another size?",
    answer: [
      FREE_SIZE_EXCHANGE
        ? `Yes. A size exchange is free, within the ${RETURN_WINDOW_DAYS}-day return window, as long as the pair is unworn.`
        : `Unworn pairs can be returned within ${RETURN_WINDOW_DAYS} days.`,
    ],
  },
  {
    id: "returns",
    question: "How do returns work?",
    answer: [`Unworn pairs can be sent back within ${RETURN_WINDOW_DAYS} days of delivery. In this concept store no order is real, so there is never anything to return.`],
    link: { href: "/shipping-returns", label: "Shipping and returns" },
  },
  {
    id: "shipping-cost",
    question: "How much is shipping?",
    answer: [
      `Standard shipping is free on orders of ${formatPrice(FREE_SHIPPING_THRESHOLD)} or more, otherwise ${formatPrice(STANDARD_SHIPPING_RATE)}. Express is ${formatPrice(EXPRESS_SHIPPING_RATE)}.`,
      `Sample delivery times: standard ${DELIVERY_ESTIMATES.standard}, express ${DELIVERY_ESTIMATES.express}.`,
    ],
  },
  {
    id: "suede-care",
    question: "How do I look after suede?",
    answer: [
      "Spray it with a suede protector before the first wear, brush it dry with a soft suede brush, and let it dry away from heat if it gets wet.",
    ],
    link: { href: "/care", label: "Care guide" },
  },
  {
    id: "rain",
    question: "Can I wear suede in the rain?",
    answer: [
      "A protector spray helps suede shrug off light rain, but it is not waterproof. If a pair gets wet, fill it with paper and let it dry at room temperature, then brush the nap.",
    ],
  },
  {
    id: "cork",
    question: "How do I care for a cork footbed?",
    answer: ["Wipe it with a barely damp cloth and keep it out of long soaks and away from direct heat."],
  },
  {
    id: "real-order",
    question: "Can I place a real order?",
    answer: [
      "No. Halden is a concept store by Ecom Elevate. The bag and the checkout work so you can try them, but no payment is taken and no order is placed.",
    ],
  },
  {
    id: "data",
    question: "What happens to what I type here?",
    answer: [
      "Your bag, favourites and checkout details stay on your device, and nothing is ever submitted as an order. Checkout details are cleared when you close the tab. The search page address includes the words you search for. There is no analytics and the site sets no cookies.",
    ],
    link: { href: "/privacy", label: "Privacy" },
  },
];
