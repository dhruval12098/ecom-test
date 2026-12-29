"use client";

import { MapPin, Package } from "lucide-react";
import Link from "next/link";
import { type FormEvent, type ReactNode, useCallback, useState } from "react";
import { toast } from "sonner";
import { inputStyle } from "@/components/checkout/parts";
import OrderCard from "@/components/orders/OrderCard";
import Dialog from "@/components/ui/Dialog";
import { card, mainButton, plainButton, textLink } from "@/components/ui/styles";
import ApiService from "@/lib/api";
import type { SavedAddress } from "@/lib/checkout";
import type { OrderInList } from "@/lib/orders";
import { formatPhone, isValidPhone, PHONE_HELP } from "@/lib/phone";
import type { Tab } from "./AccountMenu";
import AddressLines from "./AddressLines";
import { OrderActions } from "./OrdersTab";
import type { Customer } from "./useCustomer";
import { useMine } from "./useMine";

const label = "mb-2 block text-sm font-semibold text-gray-900";

function EditProfile({ customer, onChange, onClose }: { customer: Customer; onChange: (customer: Customer) => void; onClose: () => void }) {
  const [name, setName] = useState(customer.full_name || "");
  const [phone, setPhone] = useState(customer.phone ? formatPhone(customer.phone) : "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return setError("Enter your name");
    if (!isValidPhone(phone)) return setError(`Invalid phone number. ${PHONE_HELP}`);
    setIsSaving(true);
    setError("");
    try {
      onChange(await ApiService.upsertCustomer({ full_name: name.trim(), email: customer.email, phone: formatPhone(phone) }));
      toast.success("Profile updated");
      onClose();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Failed to update profile");
      setIsSaving(false);
    }
  };

  return (
    <Dialog label="Edit your details" onClose={isSaving ? () => {} : onClose} className="max-w-md">
      <form onSubmit={save} noValidate className="space-y-4 p-5 sm:p-6">
        <h2 className="text-lg font-bold">Edit your details</h2>
        <div>
          <label htmlFor="name" className={label}>Full Name</label>
          <input id="name" value={name} maxLength={120} autoComplete="name" onChange={(event) => setName(event.target.value)} className={inputStyle} />
        </div>
        <div>
          <label htmlFor="phone" className={label}>Phone Number</label>
          <input id="phone" type="tel" value={phone} maxLength={20} autoComplete="tel" onChange={(event) => setPhone(event.target.value)} placeholder="+32 4XX XX XX XX" className={inputStyle} />
        </div>
        <p className="text-xs text-gray-600">Your email is your login. Contact us to change it.</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} disabled={isSaving} className={plainButton}>Cancel</button>
          <button type="submit" disabled={isSaving} className={mainButton}>{isSaving ? "Saving..." : "Save Changes"}</button>
        </div>
      </form>
    </Dialog>
  );
}

const Detail = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="min-w-0">
    <dt className="text-sm text-gray-600">{name}</dt>
    <dd className="mt-1 break-words font-semibold text-gray-900">{children}</dd>
  </div>
);

const Head = ({ title, link, onLink }: { title: string; link?: string; onLink?: () => void }) => (
  <div className="mb-3 flex items-center justify-between gap-3">
    <h2 className="text-lg font-bold text-gray-900">{title}</h2>
    {link && <button type="button" onClick={onLink} className={`${textLink} text-sm`}>{link}</button>}
  </div>
);

const Nothing = ({ icon: Icon, children }: { icon: typeof Package; children: ReactNode }) => (
  <p className={`${card} flex items-center gap-3 p-5 text-sm text-gray-600`}><Icon className="h-5 w-5 shrink-0 text-gray-500" aria-hidden />{children}</p>
);

/** The first page of the account: who you are, your last order and where it is delivered. */
export default function ProfileTab({ customer, userId, onChange, onTab }: { customer: Customer; userId: string; onChange: (customer: Customer) => void; onTab: (tab: Tab) => void }) {
  const [isEditing, setIsEditing] = useState(false);
  const orders = useMine<OrderInList[]>(useCallback(() => ApiService.getMyOrders(userId), [userId]));
  const addresses = useMine<SavedAddress[]>(useCallback(() => ApiService.getCustomerAddresses(customer.id), [customer.id]));
  const lastOrder = orders.value?.[0];
  const address = addresses.value?.find((one) => one.is_default) ?? addresses.value?.[0];

  return (
    <div className="space-y-8">
      <section>
        <Head title="Profile Information" />
        <div className={`${card} p-5 sm:p-6`}>
          <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Detail name="Full Name">{customer.full_name || "Not set"}</Detail>
            <Detail name="Email Address">{customer.email || "Not set"}</Detail>
            <Detail name="Phone Number">{customer.phone ? formatPhone(customer.phone) : "Not set"}</Detail>
            <Detail name="Password"><Link href="/forgot-password" className={textLink}>Change Password</Link></Detail>
          </dl>
          <button type="button" onClick={() => setIsEditing(true)} className={`${plainButton} mt-6`}>Edit Info</button>
        </div>
      </section>
      <section>
        <Head title="Last order" link={lastOrder && "All orders"} onLink={() => onTab("orders")} />
        {lastOrder ? (
          <ul><OrderCard order={lastOrder}><OrderActions order={lastOrder} /></OrderCard></ul>
        ) : orders.value ? (
          <Nothing icon={Package}>You have not ordered anything yet.</Nothing>
        ) : orders.hasFailed ? (
          <Nothing icon={Package}>Your last order could not be loaded.</Nothing>
        ) : (
          <div className="skeleton h-44" />
        )}
      </section>
      <section>
        <Head title="Delivery address" link={addresses.value ? (address ? "Manage" : "Add") : undefined} onLink={() => onTab("addresses")} />
        {address ? (
          <div className={`${card} flex gap-4 p-5`}>
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#266000]" aria-hidden />
            <AddressLines address={address} />
          </div>
        ) : addresses.value ? (
          <Nothing icon={MapPin}>Save an address to order faster.</Nothing>
        ) : addresses.hasFailed ? (
          <Nothing icon={MapPin}>Your address could not be loaded.</Nothing>
        ) : (
          <div className="skeleton h-28" />
        )}
      </section>
      {isEditing && <EditProfile customer={customer} onChange={onChange} onClose={() => setIsEditing(false)} />}
    </div>
  );
}
