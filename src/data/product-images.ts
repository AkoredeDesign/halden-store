import { getProductImage } from "@/lib/images";
import type { ColourHandle, ColourName, ProductHandle, ProductImage, ProductImageView } from "@/types";

const VIEW_LABEL: Record<Exclude<ProductImageView, "detail">, string> = {
  side: "side profile",
  pair: "pair seen from above",
};

/** What each product's close-up shows (Phase 8a, checked against the photos; the same in every colour). */
const DETAIL_LABEL: Record<ProductHandle, string> = {
  ashby: "close-up of the cream leather heel tab",
  calder: "close-up of the laces and stitching",
  merrow: "close-up of the cream leather side panel",
  ellis: "close-up of the leather lining",
  soren: "close-up of the leather footbed and stitching",
  quay: "close-up of the toe and white platform sole",
  marlo: "close-up of a brass buckle",
  tobin: "close-up of the buckle",
};

/** Image record for one product, colour and view: the real file if present, else the placeholder. */
export function productImageFor(
  handle: ProductHandle,
  title: string,
  colour: { name: ColourName; handle: ColourHandle },
  view: ProductImageView,
): ProductImage {
  const image = getProductImage(handle, colour.handle, view);
  return {
    url: image.src,
    altText: `${title} in ${colour.name}, ${view === "detail" ? DETAIL_LABEL[handle] : VIEW_LABEL[view]}`,
    width: image.width,
    height: image.height,
    colour: colour.handle,
    view,
    isPlaceholder: image.isPlaceholder,
  };
}
