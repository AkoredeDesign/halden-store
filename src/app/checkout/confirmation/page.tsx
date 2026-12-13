/**
 * /checkout/confirmation: the sample confirmation after a concept order
 * (Phase 4). Reads this tab's sessionStorage only; without a placed order it
 * redirects to /cart. Nothing was sent anywhere.
 */
import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmationFallback, ConfirmationView } from "@/components/checkout/ConfirmationView";

export const metadata: Metadata = {
  title: "Thank you | Halden",
  description: "A sample order confirmation at Halden, a concept store by Ecom Elevate. No payment was taken.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function ConfirmationPage() {
  return (
    <div className="container">
      <Suspense fallback={<ConfirmationFallback />}>
        <ConfirmationView />
      </Suspense>
    </div>
  );
}
