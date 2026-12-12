import { getProductImage } from "@/lib/images";
import type { ColourHandle, ColourName, ProductHandle, ProductImage, ProductImageView } from "@/types";

const VIEW_LABEL: Record<ProductImageView, string> = {
  side: "side profile",
  pair: "pair seen from above",
  detail: "close-up of the suede and stitching",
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
    altText: `${title} in ${colour.name}, ${VIEW_LABEL[view]}`,
    width: image.width,
    height: image.height,
    colour: colour.handle,
    view,
    isPlaceholder: image.isPlaceholder,
  };
}
