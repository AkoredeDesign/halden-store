/** TEMPORARY ROUTE (replaced in Phase 6, BUILD-PLAN.md): the size and fit guide. */
import { ComingSoon, comingSoonMetadata } from "@/components/coming-soon/ComingSoon";

export const metadata = comingSoonMetadata("Size guide", "Halden sizes run EU 40 to 46. Size chart, how to measure and fit notes per collection.");

export default function SizeGuidePage() {
  return (
    <ComingSoon
      name="Size and fit guide"
      detail="Sizes run EU 40 to 46. The chart with UK and US sizes, how to measure and fit notes per collection come in a later phase."
    />
  );
}
