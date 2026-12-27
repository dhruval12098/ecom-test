"use client";

import { useSyncExternalStore } from "react";
import { type Consent, KEY, parseConsent, VERSION } from "@/lib/consent-script";

let known: { text: string | null; consent: Consent | null } = { text: null, consent: null };
let unsaved: string | null = null;
const listeners = new Set<() => void>();

const read = () => {
  let text = unsaved;
  try {
    text = localStorage.getItem(KEY) ?? unsaved;
  } catch {
    // Storage is blocked: the choice counts until the page is closed.
  }
  if (text !== known.text) known = { text, consent: parseConsent(text) };
  return known.consent;
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

export const saveConsent = (consent: Consent) => {
  unsaved = JSON.stringify({ ...consent, version: VERSION, at: Date.now() });
  try {
    localStorage.setItem(KEY, unsaved);
  } catch {
    // See above.
  }
  listeners.forEach((listener) => listener());
};

/** null: not chosen yet. undefined: the page is not running in the browser yet. */
export const useConsent = () => useSyncExternalStore<Consent | null | undefined>(subscribe, read, () => undefined);

const OPEN = "tulsi-cookie-settings";
export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN));
export const onCookieSettings = (listener: () => void) => {
  window.addEventListener(OPEN, listener);
  return () => window.removeEventListener(OPEN, listener);
};
