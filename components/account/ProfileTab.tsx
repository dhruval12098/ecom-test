"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import ApiService from "@/lib/api";
import { formatPhone, isValidPhone, PHONE_HELP } from "@/lib/phone";
import { Initial } from "./AccountMenu";
import type { Customer } from "./useCustomer";

const input = "w-full bg-white px-3 sm:px-4 py-2.5 sm:py-3 border border-black rounded-xl focus:outline-none focus:border-[#266000] focus:ring-1 focus:ring-[#266000] text-sm disabled:bg-gray-100 disabled:text-gray-700";
const label = "block text-xs sm:text-sm font-bold text-gray-900 mb-2";
const main = "bg-yellow-500 hover:bg-yellow-600 text-gray-900 py-2.5 sm:py-3 px-6 sm:px-8 rounded-xl font-bold text-sm sm:text-base transition-colors disabled:opacity-70";

export default function ProfileTab({ customer, onChange }: { customer: Customer; onChange: (customer: Customer) => void }) {
  const known = { name: customer.full_name || "", phone: customer.phone ? formatPhone(customer.phone) : "" };
  const [draft, setDraft] = useState<typeof known | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const shown = draft ?? known;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!shown.name.trim()) return void toast.error("Enter your name");
    if (!isValidPhone(shown.phone)) return void toast.error("Invalid phone number", { description: PHONE_HELP });
    setIsSaving(true);
    try {
      onChange(await ApiService.upsertCustomer({ full_name: shown.name.trim(), email: customer.email, phone: formatPhone(shown.phone) }));
      setDraft(null);
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="bg-white border border-black rounded-2xl p-4 sm:p-6 lg:p-8">
      <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6 lg:mb-8">Profile Information</h2>
      <div className="mb-6 pb-6 border-b border-gray-200">
        <Initial name={known.name} className="w-20 h-20 sm:w-24 sm:h-24 text-2xl sm:text-3xl" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div>
          <label htmlFor="name" className={label}>Full Name</label>
          <input id="name" value={shown.name} maxLength={120} autoComplete="name" disabled={!draft} onChange={(event) => setDraft({ ...shown, name: event.target.value })} className={input} />
        </div>
        <div>
          <label htmlFor="email" className={label}>Email Address</label>
          <input id="email" type="email" value={customer.email || ""} disabled aria-describedby="email-note" className={input} />
          {draft && <p id="email-note" className="mt-1 text-xs text-gray-600">Your email is your login. Contact us to change it.</p>}
        </div>
        <div>
          <label htmlFor="phone" className={label}>Phone Number</label>
          <input id="phone" type="tel" value={shown.phone} maxLength={20} autoComplete="tel" disabled={!draft} onChange={(event) => setDraft({ ...shown, phone: event.target.value })} placeholder="+32 4XX XX XX XX" className={input} />
        </div>
        <div>
          <p className={label}>Password</p>
          <Link href="/forgot-password" className="inline-block py-2.5 text-[#266000] text-sm font-semibold hover:underline">Change Password</Link>
        </div>
      </div>
      <div className="mt-6 sm:mt-8 flex justify-end gap-3">
        {draft ? (
          <>
            <button type="button" onClick={() => setDraft(null)} className="bg-white border border-black text-gray-900 py-2.5 sm:py-3 px-6 sm:px-8 rounded-xl font-bold text-sm sm:text-base hover:border-[#266000] hover:text-[#266000]">
              Cancel
            </button>
            <button key="save" type="submit" disabled={isSaving} className={main}>{isSaving ? "Saving..." : "Save Changes"}</button>
          </>
        ) : (
          <button key="edit" type="button" onClick={() => setDraft(known)} className={main}>Edit Info</button>
        )}
      </div>
    </form>
  );
}
