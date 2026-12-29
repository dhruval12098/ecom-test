"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { card, plainButton } from "@/components/ui/styles";
import ApiService from "@/lib/api";
import { supabase } from "@/lib/supabaseClient";
import type { Customer } from "./useCustomer";

const Row = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <p className="font-semibold text-gray-900 text-sm sm:text-base">{title}</p>
      <p className="text-xs sm:text-sm text-gray-600">{text}</p>
    </div>
    {children}
  </div>
);
const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h3 className="mb-3 text-sm font-semibold text-gray-600">{title}</h3>
    <div className={`${card} divide-y divide-gray-100`}>{children}</div>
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
    <div className="space-y-8">
      <h2 className="mb-4 text-xl font-bold text-gray-900">Account Settings</h2>
      {customer.last_auth_method && (
        <p className="text-sm text-gray-600">
          Last sign-in method: <strong className="text-gray-900">{customer.last_auth_method}</strong>
        </p>
      )}
      <Group title="Session">
        <Row title="Reset Password" text="Get a secure reset link by email"><Link href="/forgot-password" className={`${plainButton} shrink-0`}>Reset Password</Link></Row>
        <Row title="Log out" text="Sign out from this device"><button type="button" onClick={onLogout} className={`${plainButton} shrink-0`}>Log out</button></Row>
      </Group>
      <Group title="Privacy">
        <Row title="Download my data" text="Get a copy of your profile, addresses, orders, reviews and support requests">
          <button type="button" onClick={() => void download()} disabled={isLoading} className={`${plainButton} shrink-0`}>{isLoading ? "Collecting..." : "Download"}</button>
        </Row>
      </Group>
      <section>
        <h3 className="mb-3 text-sm font-semibold text-red-700">Danger Zone</h3>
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
