/** TEMPORARY ROUTE (replaced in Phase 4, BUILD-PLAN.md): the cart page. */
import { ComingSoon, comingSoonMetadata } from "@/components/coming-soon/ComingSoon";

export const metadata = comingSoonMetadata("Bag", "Your bag at Halden, a concept store. No real orders are taken.");

export default function CartPage() {
  return <ComingSoon name="Your bag" detail="The bag and a three-step concept checkout come in a later phase. No payment is ever taken." />;
}
