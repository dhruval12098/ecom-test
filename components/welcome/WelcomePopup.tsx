"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import Dialog from "@/components/ui/Dialog";
import { mainButton } from "@/components/ui/styles";
import { useAuth } from "@/contexts/AuthContext";
import ApiService from "@/lib/api";
import { useConsent } from "@/lib/consent";

export interface WelcomeOffer { title: string; message: string | null; discount: string; is_first_order: boolean; conditions: string[] }

const KEY = "tulsi_welcome_until";
const DAY = 24 * 60 * 60 * 1000;
const WAIT_MS = 4000;
// Nobody is disturbed while paying, logging in or leaving the newsletter.
const QUIET = /^\/(cart|checkout|order-confirmation|orders|my-orders|guest-orders|account|login|signup|forgot-password|reset-password|newsletter)(\/|$)/;

const isHidden = () => {
  try {
    return Number(localStorage.getItem(KEY)) > Date.now();
  } catch {
    // Without storage it would come back on every page, so then it is not shown at all.
    return true;
  }
};
const hideFor = (days: number) => {
  try {
    localStorage.setItem(KEY, String(Date.now() + days * DAY));
  } catch {
    // See above.
  }
};

function Offer({ offer, onClose }: { offer: WelcomeOffer; onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"ask" | "busy" | "done">("ask");
  const [error, setError] = useState("");

  const join = async (event: FormEvent) => {
    event.preventDefault();
    setState("busy");
    setError("");
    try {
      await ApiService.joinNewsletter(email.trim());
      hideFor(3650);
      setState("done");
    } catch (problem) {
      setError((problem instanceof Error && problem.message) || "Please try again.");
      setState("ask");
    }
  };

  return (
    <Dialog label={offer.title} onClose={onClose} className="max-w-md">
      <div className="relative p-6 sm:p-7">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 rounded-lg p-2 text-gray-600 hover:bg-gray-100">
          <X className="h-5 w-5" aria-hidden />
        </button>
        {state === "done" ? (
          <div role="status">
            <h2 className="pr-8 text-xl font-bold text-gray-900">Check your email</h2>
            <p className="mt-2 text-sm text-gray-700">{offer.is_first_order ? "If this is your first order with us, your" : "Your"} personal code is on its way to <strong className="break-words">{email.trim()}</strong>. Also look in your spam folder.</p>
            <button type="button" onClick={onClose} className={`${mainButton} mt-5 w-full`}>Continue shopping</button>
          </div>
        ) : (
          <>
            <h2 className="pr-8 text-xl font-bold text-gray-900">{offer.title}</h2>
            <p className="mt-3 text-4xl font-bold text-[#266000]">{offer.discount} off</p>
            <p className="mt-1 text-sm font-semibold text-gray-900">{offer.is_first_order ? "your first order" : "your order"}</p>
            {offer.message && <p className="mt-3 text-sm text-gray-700">{offer.message}</p>}
            <form onSubmit={join} className="mt-5 space-y-3">
              <label htmlFor="welcome-email" className="block text-sm font-semibold text-gray-900">Your email address</label>
              <input
                id="welcome-email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@email.com"
                aria-describedby="welcome-terms" aria-invalid={Boolean(error) || undefined}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-3 text-base focus:border-[#266000] focus:outline-none"
              />
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <button type="submit" disabled={state === "busy"} className={`${mainButton} w-full`}>{state === "busy" ? "One moment..." : "Email me my code"}</button>
            </form>
            <p id="welcome-terms" className="mt-3 text-xs text-gray-600">
              You join our newsletter and can stop at any time. <Link href="/privacy-policy" onClick={onClose} className="underline">Privacy policy</Link>
            </p>
            <p className="mt-3 text-sm text-gray-700">
              No newsletter? <Link href="/signup" onClick={onClose} className="font-semibold text-[#266000] underline">Create an account</Link> and get the code too.
            </p>
            <ul className="mt-4 list-disc space-y-0.5 border-t border-gray-200 pl-4 pt-4 text-xs text-gray-600">
              {offer.conditions.map((condition) => <li key={condition}>{condition}</li>)}
            </ul>
          </>
        )}
      </div>
    </Dialog>
  );
}

/** Shown once to a new visitor, after the cookie question is answered. Closing it keeps it away for 30 days. */
export default function WelcomePopup({ offer }: { offer: WelcomeOffer | null | undefined }) {
  const pathname = usePathname() ?? "/";
  const { user, loading } = useAuth();
  const hasAnswered = Boolean(useConsent());
  const [isOpen, setIsOpen] = useState(false);
  const mayShow = Boolean(offer) && hasAnswered && !loading && !user && !QUIET.test(pathname);

  useEffect(() => {
    if (!mayShow || isHidden()) return;
    const timer = setTimeout(() => {
      // Not on top of another window, such as the menu.
      if (!document.querySelector("dialog[open]")) setIsOpen(true);
    }, WAIT_MS);
    return () => clearTimeout(timer);
  }, [mayShow, pathname]);

  if (!isOpen || !offer || user) return null;
  const close = () => {
    if (!isHidden()) hideFor(30);
    setIsOpen(false);
  };
  return <Offer offer={offer} onClose={close} />;
}
