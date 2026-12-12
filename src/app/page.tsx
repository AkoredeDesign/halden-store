import type { Metadata } from "next";
import { Hero } from "@/components/home/Hero";
import { getProduct, heroChips } from "@/data";
import { getProductImage } from "@/lib/images";

export const metadata: Metadata = {
  title: "Halden · Suede shoes in warm neutrals",
  description:
    "Suede court shoes, loafers and cork sandals in warm neutrals. A concept store by Ecom Elevate: no real orders.",
};

const heroProduct = getProduct("ashby");

export default function Home() {
  return (
    <>
      <Hero
        image={getProductImage(heroProduct.handle, "stone", "hero")}
        imageAlt={`${heroProduct.title} court shoe in Stone suede, three-quarter view`}
        chips={heroChips}
      />
    </>
  );
}
