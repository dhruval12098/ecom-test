"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import AccountMenu, { type Tab, TABS } from "@/components/account/AccountMenu";
import AddressesTab from "@/components/account/AddressesTab";
import OrdersTab from "@/components/account/OrdersTab";
import ProfileTab from "@/components/account/ProfileTab";
import SettingsTab from "@/components/account/SettingsTab";
import { useCustomer } from "@/components/account/useCustomer";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabaseClient";

const Loading = () => <main className="min-h-screen flex items-center justify-center text-gray-600"><p role="status">Loading your account...</p></main>;

function Account() {
  const router = useRouter();
  const wanted = useSearchParams().get("tab");
  const tab: Tab = TABS.find(({ id }) => id === wanted)?.id ?? "profile";
  const { user, loading } = useAuth();
  const { customer, setCustomer, hasFailed, retry } = useCustomer(user);
  const [isAsking, setIsAsking] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  // Somebody who deletes the account goes to the home page, not to the login page.
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!loading && !user && !isDeleting) router.replace("/login");
  }, [loading, user, isDeleting, router]);

  const logout = async () => {
    setIsLeaving(true);
    const { error } = await supabase.auth.signOut();
    setIsLeaving(false);
    setIsAsking(false);
    if (error) return void toast.error("Failed to log out");
    toast.success("Logged out");
    router.replace("/login");
  };

  if (!user) return <Loading />;
  return (
    <main className="min-h-screen bg-white py-8 sm:py-10 lg:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-6 sm:mb-8">My Account</h1>
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 sm:gap-8">
          <AccountMenu
            tab={tab}
            name={customer?.full_name || user.email?.split("@")[0] || ""}
            email={customer?.email || user.email || ""}
            // The address keeps the tab, so "back" and a reload show the same one.
            onTab={(next) => router.push(`/account?tab=${next}`, { scroll: false })}
            onLogout={() => setIsAsking(true)}
          />
          <div className="lg:col-span-3 min-w-0">
            {hasFailed ? (
              <p role="alert" className="text-sm text-red-700">
                We could not load your account. <button type="button" onClick={retry} className="font-semibold underline">Try again</button>
              </p>
            ) : !customer ? (
              <div role="status" className="skeleton h-64"><span className="sr-only">Loading your account</span></div>
            ) : (
              <>
                {tab === "profile" && <ProfileTab customer={customer} onChange={setCustomer} />}
                {tab === "orders" && <OrdersTab customerId={customer.id} />}
                {tab === "addresses" && <AddressesTab customer={customer} />}
                {tab === "settings" && <SettingsTab customer={customer} onLogout={() => setIsAsking(true)} onDeleting={setIsDeleting} />}
              </>
            )}
          </div>
        </div>
      </div>
      {isAsking && (
        <ConfirmDialog
          title="Log out?"
          text="Are you sure you want to log out from this device?"
          action="Log out"
          busy={isLeaving}
          onClose={() => setIsAsking(false)}
          onConfirm={() => void logout()}
        />
      )}
    </main>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Account />
    </Suspense>
  );
}
