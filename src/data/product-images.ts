import type { ColourHandle, ColourName, ProductHandle, ProductImage, ProductImageView } from "@/types";

const VIEW_LABEL: Record<ProductImageView, string> = {
  side: "side profile",
  pair: "pair seen from above",
  detail: "close-up of the suede and stitching",
};

/** Image record for one product, colour and view (placeholder paths for now). */
export function productImageFor(
  handle: ProductHandle,
  title: string,
  colour: { name: ColourName; handle: ColourHandle },
  view: ProductImageView,
): ProductImage {
  return {
    url: `/placeholders/${handle}-${colour.handle}-${view}.svg`,
    altText: `${title} in ${colour.name}, ${VIEW_LABEL[view]}`,
    width: 1600,
    height: 2000,
    colour: colour.handle,
    view,
    isPlaceholder: true,
  };
}
