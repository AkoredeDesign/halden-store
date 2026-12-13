/**
 * /cart: the full bag (Phase 4). The bag lives in the browser, so the body
 * renders there only (CartPageView); the server HTML is the heading and a
 * no-JavaScript message. noindex comes from the root layout and the
 * X-Robots-Tag header, and is set here too.
 */
import type { Metadata } from "next";
import { Suspense } from "react";
import { CartPageFallback, CartPageView } from "@/components/cart/CartPageView";

export const metadata: Metadata = {
  title: "Bag | Halden",
  description: "Your bag at Halden, a concept store by Ecom Elevate. No real orders are taken and no payment is collected.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function CartPage() {
  return (
    <div className="container">
      <Suspense fallback={<CartPageFallback />}>
        <CartPageView />
      </Suspense>
    </div>
  );
}
