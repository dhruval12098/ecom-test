import type { SupabaseClient } from "@supabase/supabase-js";

// The login library is large, and most visitors are not logged in. So it only loads for a saved login,
// for a link that logs in, and with the pages that log someone in.
let client: SupabaseClient | null = null;
const waiting = new Set<(client: SupabaseClient) => void>();

/** supabaseClient.ts tells here that it is loaded. */
export const announceLogin = (loaded: SupabaseClient) => {
  client = loaded;
  waiting.forEach((listener) => listener(loaded));
};

/** Calls the listener as soon as the login library is there. Gives back how to stop waiting. */
export const onLoginLoaded = (listener: (client: SupabaseClient) => void) => {
  waiting.add(listener);
  if (client) listener(client);
  return () => void waiting.delete(listener);
};

export const isLoginKey = (key: string | null) => /^sb-.+-auth-token$/.test(key ?? "");

const mayBeLoggedIn = () => {
  // Back from Google, or a link from an email.
  if (/[?#&](code|access_token|token_hash|error|error_code)=/.test(window.location.search + window.location.hash)) return true;
  try {
    return [window.localStorage, window.sessionStorage].some((storage) => Object.keys(storage).some(isLoginKey));
  } catch {
    return false;
  }
};

/** The login library, or null when nobody can be logged in. */
export const loadLogin = async () => client ?? (mayBeLoggedIn() ? (await import("@/lib/supabaseClient")).supabase : null);
