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
/**
 * Class the head script adds to <html> next to "js": layout that only works
 * with the scene script (the pinned materials story) keys on it. Unlike "js",
 * the 4 s reveal failsafe never removes it: on a slow network the scripts are
 * often still loading after 4 s, and dropping the pinned layout then shifted
 * the whole viewport (Phase 7b step 7). It is removed only if the motion
 * script has not started motionLimits.revealFailsafeMs after window "load",
 * i.e. when the scripts failed. CSS writes the same string as :global(.js-scene).
 */
export const SCENE_CLASS = "js-scene";
