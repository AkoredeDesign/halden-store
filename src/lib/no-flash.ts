/**
 * The no-flash head script (MOTION.md rule 7). It runs before first paint and
 * adds class "js" to <html>. CSS hides reveal targets only under
 * html.js AND prefers-reduced-motion: no-preference, so:
 * - without JavaScript the class is never added and everything is visible;
 * - with reduced motion nothing is hidden at all;
 * - failsafe: if the motion script (src/lib/gsap.ts) has not started within
 *   motionLimits.revealFailsafeMs, the class is removed again, and only on pages
 *   that have reveal targets, so nothing stays hidden if a script fails.
 * - it also adds SCENE_CLASS ("js-scene"), which the pinned materials story
 *   keys on. The 4 s failsafe leaves it alone (a slow network is not a failed
 *   script; removing the pinned layout mid-load shifted the whole viewport,
 *   Phase 7b step 7). It is removed only if the motion script has still not
 *   started motionLimits.revealFailsafeMs after window "load", when every
 *   script has loaded or failed.
 *
 * Filtered collection URLs: when a /collections/<handle> address carries a
 * filter or sort parameter, the script also sets VIEW_PENDING on <html>, so
 * the default (unfiltered) view the static HTML holds is never painted. The
 * collection browser removes it in the same layout effect that applies the
 * URL state (before paint); failsafe: it is removed after
 * motionLimits.maxHiddenMs whatever happens, so prices are never hidden longer.
 */
import { FILTER_PARAMS } from "./collection-filter";
import { motionLimits } from "./motion";
import { SCENE_CLASS, VIEW_PENDING } from "./motion-attributes";

const filterParamPattern = `[?&](${Object.values(FILTER_PARAMS).join("|")})=`;

export const noFlashScript = `(function(){var d=document.documentElement;d.classList.add("js","${SCENE_CLASS}");if(/^\\/collections\\/[^/]+\\/?$/.test(location.pathname)&&/${filterParamPattern}/.test(location.search)){d.setAttribute("${VIEW_PENDING}","");setTimeout(function(){d.removeAttribute("${VIEW_PENDING}")},${motionLimits.maxHiddenMs})}setTimeout(function(){if(!window.__haldenMotionReady&&document.querySelector("[data-motion-reveal],[data-motion-hero]")){d.classList.remove("js")}},${motionLimits.revealFailsafeMs});addEventListener("load",function(){setTimeout(function(){if(!window.__haldenMotionReady)d.classList.remove("${SCENE_CLASS}")},${motionLimits.revealFailsafeMs})})})();`;

/**
 * Rendered inside <noscript> in the head: without JavaScript, every element
 * marked data-js-only (filter and sort controls) is hidden, because it could
 * not work. With JavaScript the browser ignores it, so nothing shifts.
 */
export const noScriptStyle = "<style>[data-js-only]{display:none!important}</style>";
