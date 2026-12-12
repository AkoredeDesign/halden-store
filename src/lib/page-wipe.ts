/**
 * The link between TransitionLink (many) and PageWipe (one, in the layout).
 * A link asks for a wipe with the navigation to run once the page is covered;
 * if no wipe is mounted or it declines, the link navigates normally.
 */
export type WipeRequest = (navigate: () => void) => boolean;

let handler: WipeRequest | null = null;

export function registerWipe(next: WipeRequest | null) {
  handler = next;
}

/** True when the wipe took over the navigation. */
export function requestWipe(navigate: () => void): boolean {
  return handler ? handler(navigate) : false;
}
