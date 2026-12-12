/** TEMPORARY ROUTE (replaced in Phase 6, BUILD-PLAN.md): the about and craft page. */
import { ComingSoon, comingSoonMetadata } from "@/components/coming-soon/ComingSoon";

export const metadata = comingSoonMetadata("About", "About Halden, an invented suede footwear brand and a concept store by Ecom Elevate.");

export default function AboutPage() {
  return <ComingSoon name="About Halden" detail="The story, the materials and how the shoes are made. Halden is an invented brand." />;
}
