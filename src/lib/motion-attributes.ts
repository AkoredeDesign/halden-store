/**
 * Data attributes shared by the motion layer, CSS and tests. A plain module
 * (not "use client"), so server components can read the real strings.
 */
export const REVEAL_TARGET = "data-motion-reveal";
export const REVEAL_DONE = "data-motion-done";
export const REVEAL_FROM = "data-motion-from";
/**
 * Set on <html> by the head script when a collection URL carries filter or
 * sort parameters; the collection browser stays hidden (visibility, space
 * kept) until it has applied them, or until motionLimits.maxHiddenMs.
 */
export const VIEW_PENDING = "data-view-pending";
