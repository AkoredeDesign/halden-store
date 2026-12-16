/**
 * Real 404 status for unknown collection and product handles.
 *
 * With Cache Components, `dynamicParams = false` is not available, and a
 * notFound() in the page runs after the prerendered shell has started the
 * response with 200 (Next 16 docs: route-segment-config/dynamicParams.md,
 * "With Cache Components", and loading.md, "Status codes"). The documented way
 * to send a 404 status is to check the slug here, before streaming starts.
 *
 * The check is a Set lookup against plain handle lists (no catalogue loaded),
 * and the matcher keeps the proxy off every other path. Unknown handles are
 * rewritten to a path no route matches, so Next serves the site's own
 * not-found page with status 404. The pages still call notFound() as a backstop.
 *
 * Real images share these paths (public/products/ashby-stone-side.webp,
 * public/collections/cork.webp), and Proxy runs before public files are
 * served, so files in the generated image list (a plain string list) pass.
 */
import { NextResponse, type NextRequest } from "next/server";
import { availableImageFiles } from "@/data/generated/image-files";
import { collectionPageHandles, productHandles } from "@/data/handles";

const known: Record<string, ReadonlySet<string>> = {
  collections: new Set(collectionPageHandles),
  products: new Set(productHandles),
};

const imageFiles: ReadonlySet<string> = new Set(availableImageFiles);

/** A path with no route, so the not-found page renders with status 404. */
const NOT_FOUND_PATH = "/404";

export function proxy(request: NextRequest) {
  const [, section = "", handle = ""] = request.nextUrl.pathname.split("/");
  if (known[section]?.has(handle) || imageFiles.has(`${section}/${handle}`)) return NextResponse.next();
  return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), { status: 404 });
}

export const config = {
  matcher: ["/collections/:handle", "/products/:handle"],
};
