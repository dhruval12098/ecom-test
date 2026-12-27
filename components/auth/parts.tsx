"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ComponentProps, useState, useSyncExternalStore } from "react";
import TextField from "@/components/forms/TextField";
import { supabase } from "@/lib/supabaseClient";

export const authField = "border border-gray-400 rounded-xl";
const LAST_METHOD = "tulsi_last_auth_method";
const PENDING_METHOD = "tulsi_pending_auth_method";

/** Remembers how somebody logs in; it is only shown once that worked (see AuthContext). */
export const rememberPendingMethod = (method: string) => {
  try {
    localStorage.setItem(PENDING_METHOD, method);
  } catch {
    // Storage is blocked. Logging in works without it.
  }
};

const readLastMethod = () => {
  try {
    return localStorage.getItem(LAST_METHOD);
  } catch {
    return null;
  }
};
const never = () => () => {};
export const LastMethod = () => {
  const method = useSyncExternalStore(never, readLastMethod, () => null);
  return method ? <p className="mb-4 text-xs text-gray-600">Last sign-in method: <strong className="text-gray-800">{method}</strong></p> : null;
};

export const BackButton = () => {
  const router = useRouter();
  return (
    <button
      type="button"
      // Somebody who opened this page directly has nothing to go back to.
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
      className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-black mb-4"
    >
      <ArrowLeft className="w-4 h-4" aria-hidden />
      Back
    </button>
  );
};

export function PasswordField(props: Omit<ComponentProps<typeof TextField>, "type" | "children">) {
  const [isShown, setIsShown] = useState(false);
  return (
    <TextField {...props} required type={isShown ? "text" : "password"} className={`${authField} pr-16`}>
      <button
        type="button"
        aria-label={isShown ? "Hide password" : "Show password"}
        onClick={() => setIsShown(!isShown)}
        className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-gray-600 hover:text-black text-sm"
      >
        {isShown ? "Hide" : "Show"}
      </button>
    </TextField>
  );
}

export const SubmitButton = ({ children, disabled }: { children: string; disabled: boolean }) => (
  <button type="submit" disabled={disabled} className="w-full py-3 rounded-xl bg-black text-white font-semibold text-sm hover:bg-[#111827] transition-colors disabled:opacity-60">
    {children}
  </button>
);

export function GoogleButton({ text, onError }: { text: string; onError: (message: string) => void }) {
  const start = async () => {
    onError("");
    rememberPendingMethod("Google");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/account` } });
    if (error) onError(error.message);
  };
  return (
    <>
      <div className="flex items-center my-6">
        <div className="flex-1 border-t border-gray-200" />
        <span className="px-4 text-xs text-gray-600">{text}</span>
        <div className="flex-1 border-t border-gray-200" />
      </div>
      <button
        type="button"
        onClick={() => void start()}
        className="w-full py-3 rounded-full border border-gray-300 bg-white text-black font-semibold text-sm hover:bg-gray-50 hover:shadow-sm transition-colors inline-flex items-center justify-center gap-2"
      >
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
          <path fill="#FFC107" d="M43.6 20.4H42V20H24v8h11.3C33.7 32.4 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 6 .9 8.4 2.6l5.7-5.7C34.6 6.2 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.6z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.1 18.9 12 24 12c3.1 0 6 .9 8.4 2.6l5.7-5.7C34.6 6.2 29.5 4 24 4 16.2 4 9.4 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 10.1-2 13.7-5.3l-6.3-5.2C29.3 36 26.8 37 24 37c-5.2 0-9.7-3.5-11.3-8.3l-6.6 5.1C9.2 39.7 16.1 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.4H42V20H24v8h11.3c-1.2 3-3.6 5.4-6.6 6.6l6.3 5.2C36 38.8 44 34 44 24c0-1.3-.1-2.6-.4-3.6z" />
        </svg>
        Continue with Google
      </button>
    </>
  );
}
