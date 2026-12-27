"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/Dialog";
import ApiService from "@/lib/api";
import { supabase } from "@/lib/supabaseClient";
import type { Customer } from "./useCustomer";

const button = "inline-flex items-center justify-center bg-white border border-black text-gray-900 px-5 sm:px-6 py-2 rounded-xl font-bold text-sm sm:text-base hover:border-[#266000] hover:text-[#266000] transition-colors disabled:opacity-70 shrink-0";

const Row = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
    <div>
      <p className="font-semibold text-gray-900 text-sm sm:text-base">{title}</p>
      <p className="text-xs sm:text-sm text-gray-600">{text}</p>
    </div>
    {children}
  </div>
);
const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-6 sm:mb-8 pb-6 sm:pb-8 border-b border-gray-200 space-y-4 sm:space-y-5">
    <h3 className="text-base sm:text-lg font-bold text-gray-900">{title}</h3>
    {children}
  </section>
);

export default function SettingsTab({ customer, onLogout, onDeleting }: { customer: Customer; onLogout: () => void; onDeleting: (isBusy: boolean) => void }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const download = async () => {
    setIsLoading(true);
    try {
      const file = new Blob([JSON.stringify(await ApiService.getMyData(), null, 2)], { type: "application/json" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = "my-tulsi-data.json";
      link.click();
      URL.revokeObjectURL(link.href);
      toast.success("Your data is downloaded");
    } catch (error) {
      toast.error("Could not collect your data", { description: error instanceof Error ? error.message : undefined });
    } finally {
      setIsLoading(false);
    }
  };

  const remove = async () => {
    setIsDeleting(true);
    onDeleting(true);
    try {
      await ApiService.deleteMyAccount();
      // The login no longer exists, so only this browser has to forget it.
      await supabase.auth.signOut({ scope: "local" });
      toast.success("Your account is deleted");
      router.replace("/");
    } catch (error) {
      toast.error("Your account could not be deleted", { description: error instanceof Error ? error.message : undefined });
      setIsDeleting(false);
      onDeleting(false);
      setIsAsking(false);
    }
  };

  return (
    <div className="bg-white border border-black rounded-2xl p-4 sm:p-6 lg:p-8">
      <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6">Account Settings</h2>
      {customer.last_auth_method && (
        <p className="mb-6 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-xs sm:text-sm text-gray-700">
          Last sign-in method: <strong className="text-gray-900">{customer.last_auth_method}</strong>
        </p>
      )}
      <Group title="Session">
        <Row title="Reset Password" text="Get a secure reset link by email"><Link href="/forgot-password" className={button}>Reset Password</Link></Row>
        <Row title="Log out" text="Sign out from this device"><button type="button" onClick={onLogout} className={button}>Log out</button></Row>
      </Group>
      <Group title="Privacy">
        <Row title="Download my data" text="Get a copy of your profile, addresses, orders, reviews and support requests">
          <button type="button" onClick={() => void download()} disabled={isLoading} className={button}>{isLoading ? "Collecting..." : "Download"}</button>
        </Row>
      </Group>
      <section>
        <h3 className="text-base sm:text-lg font-bold text-red-700 mb-3 sm:mb-4">Danger Zone</h3>
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 sm:p-6">
          <Row title="Delete Account" text="Permanently delete your account and personal data">
            <button type="button" onClick={() => setIsAsking(true)} className="bg-white border border-red-700 text-red-700 px-5 sm:px-6 py-2 rounded-xl font-bold text-sm sm:text-base hover:bg-red-700 hover:text-white transition-colors shrink-0">
              Delete Account
            </button>
          </Row>
        </div>
      </section>
      {isAsking && (
        <ConfirmDialog
          title="Delete your account?"
          text={
            <>
              <p>Your login, addresses, messages and the name on your reviews are deleted for good. This cannot be undone.</p>
              <p className="mt-2">Orders stay in our bookkeeping, because the law requires it.</p>
            </>
          }
          action="Delete my account"
          isDangerous
          busy={isDeleting}
          onClose={() => setIsAsking(false)}
          onConfirm={() => void remove()}
        />
      )}
    </div>
  );
}
