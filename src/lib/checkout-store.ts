"use client";
/**
 * Checkout storage: this tab's sessionStorage ONLY, never localStorage. The
 * browser clears it when the tab closes. The details draft keeps a refresh
 * from losing what was typed and is cleared when the concept order is
 * placed; the placed-order snapshot feeds the confirmation page until the tab
 * closes. If sessionStorage is blocked, both live in memory for the visit.
 *
 * Nothing here is sent anywhere: no request, no cookie, no server.
 */
import { isPlacedOrder, toDetails, type CheckoutDetails, type PlacedOrder } from "./checkout";

export const CHECKOUT_DRAFT_KEY = "halden:checkout";
export const CHECKOUT_ORDER_KEY = "halden:order";

const memory = new Map<string, string>();

function session(): Storage | null {
  try {
    const store = window.sessionStorage;
    const probe = "__halden_probe__";
    store.setItem(probe, probe);
    store.removeItem(probe);
    return store;
  } catch {
    return null;
  }
}

function read(key: string): unknown {
  try {
    const raw = session()?.getItem(key) ?? memory.get(key) ?? null;
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try {
    session()?.setItem(key, raw);
  } catch {
    // Blocked or full: the in-memory copy keeps the visit working.
  }
}

function remove(key: string) {
  memory.delete(key);
  try {
    session()?.removeItem(key);
  } catch {
    // Nothing to clear.
  }
}

export function readDraft(): CheckoutDetails {
  return toDetails(read(CHECKOUT_DRAFT_KEY));
}

export function writeDraft(details: CheckoutDetails) {
  write(CHECKOUT_DRAFT_KEY, details);
}

export function clearDraft() {
  remove(CHECKOUT_DRAFT_KEY);
}

export function readOrder(): PlacedOrder | null {
  const value = read(CHECKOUT_ORDER_KEY);
  return isPlacedOrder(value) ? value : null;
}

export function writeOrder(order: PlacedOrder) {
  write(CHECKOUT_ORDER_KEY, order);
}
