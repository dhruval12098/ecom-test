"use client";

import type { Session } from "@supabase/supabase-js";
import { createContext, startTransition, useContext, useEffect, useMemo, useState } from "react";
import { isLoginKey, loadLogin, onLoginLoaded } from "@/lib/login";

export type AuthUser = { id: string; email?: string | null; phone?: string | null };
type AuthContextValue = { user: AuthUser | null; loading: boolean };

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** The way of logging in is only remembered once it worked. */
const rememberMethod = () => {
  try {
    const pending = localStorage.getItem("tulsi_pending_auth_method");
    if (!pending) return;
    localStorage.setItem("tulsi_last_auth_method", pending);
    localStorage.removeItem("tulsi_pending_auth_method");
  } catch {
    // Storage is blocked. Logging in works without it.
  }
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const show = (session: Session | null) => {
      const next = session?.user ?? null;
      if (next) rememberMethod();
      // The login is renewed every hour and when the tab is opened again. Pages only load again for another person.
      setUser((shown) =>
        shown?.id === next?.id && shown?.email === next?.email && shown?.phone === next?.phone
          ? shown
          : next && { id: next.id, email: next.email, phone: next.phone }
      );
      setLoading(false);
    };
    let stopListening = () => {};
    const stopWaiting = onLoginLoaded(({ auth }) => {
      auth.getSession().then(({ data }) => show(data.session), () => show(null));
      const { data } = auth.onAuthStateChange((_event, session) => show(session));
      stopListening = () => data.subscription.unsubscribe();
    });
    const nobody = () => startTransition(() => show(null));
    const look = () => loadLogin().then((login) => login || nobody(), nobody);
    look();
    // Someone logged in in another tab.
    const onStorage = (event: StorageEvent) => event.newValue && isLoginKey(event.key) && look();
    window.addEventListener("storage", onStorage);
    return () => {
      stopWaiting();
      stopListening();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const value = useMemo(() => ({ user, loading }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
