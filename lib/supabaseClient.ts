import { createClient } from "@supabase/supabase-js";
import { announceLogin } from "@/lib/login";

const FORGET_LATER = "tulsi_forget_login";

/** Without "Remember me" the login only lasts until the browser tab is closed. */
export const keepLoggedIn = (isKept: boolean) => {
  try {
    if (isKept) localStorage.removeItem(FORGET_LATER);
    else localStorage.setItem(FORGET_LATER, "1");
  } catch {
    // Storage is blocked: the login only lasts as long as the page.
  }
};

const storage = {
  getItem: (key: string) => sessionStorage.getItem(key) ?? localStorage.getItem(key),
  setItem: (key: string, value: string) => {
    const [used, other] = localStorage.getItem(FORGET_LATER) ? [sessionStorage, localStorage] : [localStorage, sessionStorage];
    used.setItem(key, value);
    other.removeItem(key);
  },
  removeItem: (key: string) => {
    sessionStorage.removeItem(key);
    localStorage.removeItem(key);
  }
};

const canStore = () => {
  try {
    return typeof window !== "undefined" && Boolean(window.localStorage && window.sessionStorage);
  } catch {
    return false;
  }
};

export const supabase = createClient(
  // Without these settings the shop still opens; logging in then says that it failed.
  process.env.NEXT_PUBLIC_SUPABASE_URL || "http://localhost:54321",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "public-anon-key",
  canStore() ? { auth: { storage } } : undefined
);
announceLogin(supabase);
