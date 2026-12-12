/**
 * The ONE place the font pairing is chosen.
 *
 * To switch pairing, change the single import path below to
 * "./fonts/pairing-a", "./fonts/pairing-b" or "./fonts/pairing-c".
 * Compare them at /dev/fonts (development only).
 *
 * Each pairing is two self-hosted families (next/font), at most four weights
 * in total, exposed as the CSS variables --font-heading and --font-body.
 * Chosen: B (Newsreader and Instrument Sans), picked by the owner in December 2026.
 */
import { body, heading, label } from "./fonts/pairing-b";

/** Class names that define --font-heading and --font-body; put on <html>. */
export const fontVariables = `${heading.variable} ${body.variable}`;

export const activePairingLabel = label;
