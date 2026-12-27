"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import Dialog from "@/components/ui/Dialog";
import { onCookieSettings, saveConsent, useConsent } from "@/lib/consent";

const choice = "rounded-lg border border-[#173A00] px-4 py-2.5 text-sm font-semibold";
const plain = `${choice} bg-white text-[#173A00] hover:bg-gray-50`;
const filled = `${choice} bg-[#173A00] text-white hover:bg-[#266000]`;

function Settings({ external, onClose }: { external: boolean; onClose: () => void }) {
  const [isAllowed, setIsAllowed] = useState(external);
  const save = (allowed: boolean) => {
    saveConsent({ external: allowed });
    toast.success("Your choice is saved");
    onClose();
  };
  return (
    <Dialog label="Cookie settings" onClose={onClose} className="max-w-lg">
      <div className="p-5 sm:p-6">
        <h2 className="text-lg font-bold mb-4">Cookie settings</h2>
        <div className="space-y-4 text-sm text-gray-700">
          <label className="flex items-start gap-3">
            <input type="checkbox" checked disabled className="mt-1 h-4 w-4 shrink-0" />
            <span><strong className="block text-gray-900">Necessary (always on)</strong>Your cart, your login, your wishlist and your order. The shop does not work without these.</span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={isAllowed} onChange={(event) => setIsAllowed(event.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[#266000]" />
            <span><strong className="block text-gray-900">Content from others</strong>The map from Google on our contact page. Google then receives your IP address and may set cookies.</span>
          </label>
        </div>
        <p className="mt-4 text-sm"><Link href="/cookie-policy" onClick={onClose} className="font-semibold text-[#266000] underline">Read our cookie policy</Link></p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={() => save(false)} className={plain}>Reject all</button>
          <button type="button" onClick={() => save(isAllowed)} className={filled}>Save my choice</button>
        </div>
      </div>
    </Dialog>
  );
}

/** Asks once. Nothing from other companies loads before the visitor says yes; rejecting is as easy as accepting. */
export default function CookieBanner() {
  const consent = useConsent();
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => onCookieSettings(() => setIsOpen(true)), []);

  return (
    <>
      {/* Also part of the page before the browser runs our code, so that it shows at once. */}
      {consent == null && !isOpen && (
        <section aria-label="Cookies" className="cookie-question fixed inset-x-0 bottom-0 z-[60] border-t border-gray-300 bg-white p-4 shadow-[0_-4px_24px_rgba(0,0,0,0.12)]">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:gap-6">
            <p className="flex-1 text-sm text-gray-700">
              We only use what the shop needs to work, and we do not follow you. With your permission we also show a map from Google.{" "}
              <Link href="/cookie-policy" className="font-semibold text-[#266000] underline">Cookie policy</Link>
            </p>
            <div className="grid grid-cols-3 gap-2 md:flex">
              <button type="button" onClick={() => saveConsent({ external: true })} className={filled}>Accept</button>
              <button type="button" onClick={() => saveConsent({ external: false })} className={filled}>Reject</button>
              <button type="button" onClick={() => setIsOpen(true)} className={plain}>Settings</button>
            </div>
          </div>
        </section>
      )}
      {isOpen && <Settings external={consent?.external ?? false} onClose={() => setIsOpen(false)} />}
    </>
  );
}
