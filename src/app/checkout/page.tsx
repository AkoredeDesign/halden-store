/**
 * /checkout: the three-step concept checkout (Phase 4). No payment is taken,
 * no order is placed and nothing is sent anywhere; see CheckoutView. The body
 * renders in the browser only (the bag and the details are browser storage).
 */
import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutFallback, CheckoutView } from "@/components/checkout/CheckoutView";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Checkout",
    description: "A three-step concept checkout at Halden, by Ecom Elevate. No payment is taken and no order is placed.",
    path: "/checkout",
  }),
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function CheckoutPage() {
  return (
    <div className="container">
      <Suspense fallback={<CheckoutFallback />}>
        <CheckoutView />
      </Suspense>
    </div>
  );
}
