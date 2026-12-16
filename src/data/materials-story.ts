/**
 * The pinned materials story on the home page (Phase 6b): three panels, one
 * per material. Every sentence restates the product data (src/data/products.ts:
 * materials, details, colours and the suede care line); nothing about where or
 * how the real shoes are made, because they are not made (concept store).
 */
import type { MaterialsImage } from "@/lib/images";

export interface MaterialsPanel {
  id: MaterialsImage;
  label: string;
  title: string;
  text: readonly string[];
  imageAlt: string;
  link: { href: string; label: string };
}

export const materialsStory = {
  eyebrow: "Materials",
  title: "Suede, stitching and sole",
  panels: [
    {
      id: "suede",
      label: "01",
      title: "A suede upper on every shoe",
      text: [
        "Every Halden shoe has a suede upper, from the court shoes to the cork sandals.",
        "It comes in three warm neutrals: stone, sand and espresso.",
        "A soft suede brush lifts the nap again after wear.",
      ],
      imageAlt: "Close-up of brushed suede in a warm sand colour",
      link: { href: "/care", label: "Suede care" },
    },
    {
      id: "stitching",
      label: "02",
      title: "Tonal stitching and leather details",
      text: [
        "Calder is sewn with tonal stitching, in thread the colour of its suede.",
        "Leather is used in small places: a cream heel tab on Ashby, a cream side panel on Merrow.",
        "Ellis is lined in leather, and Soren has a soft leather footbed.",
      ],
      imageAlt: "Close-up of tonal stitching along a suede seam",
      link: { href: "/products/calder", label: "See Calder" },
    },
    {
      id: "sole",
      label: "03",
      title: "Gum, white rubber and cork",
      text: [
        "Ashby and Merrow sit on gum soles.",
        "Calder has a white rubber cupsole, and Quay a thick white platform sole.",
        "Marlo and Tobin stand on cork footbeds; Tobin adds a dark rubber outsole.",
      ],
      imageAlt: "Side view of a gum rubber sole with stitching along the welt, under sand suede",
      link: { href: "/collections/all", label: "Shop all shoes" },
    },
  ],
} as const satisfies { eyebrow: string; title: string; panels: readonly MaterialsPanel[] };
