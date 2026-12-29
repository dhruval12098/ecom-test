"use client";

import { MapPin, X } from "lucide-react";
import { type FormEvent, useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { Field, inputStyle } from "@/components/checkout/parts";
import Dialog, { ConfirmDialog } from "@/components/ui/Dialog";
import EmptyState from "@/components/ui/EmptyState";
import { card, mainButton } from "@/components/ui/styles";
import ApiService from "@/lib/api";
import { checkDelivery, checkPersonal, type CheckoutForm, COUNTRIES, EMPTY_FORM, type FormErrors, fromAddress, fromProfile, type SavedAddress, toAddress } from "@/lib/checkout";
import { formatPhone } from "@/lib/phone";
import AddressLines from "./AddressLines";
import type { Customer } from "./useCustomer";
import { useMine } from "./useMine";

const messageOf = (error: unknown, other: string) => (error instanceof Error && error.message) || other;

function AddressForm({ customer, address, onSaved, onClose }: { customer: Customer; address: SavedAddress | null; onSaved: () => void; onClose: () => void }) {
  const [form, setForm] = useState<CheckoutForm>(() => (address ? fromAddress(address, EMPTY_FORM) : fromProfile(customer, EMPTY_FORM)));
  const [label, setLabel] = useState(address?.label || "");
  const [isDefault, setIsDefault] = useState(Boolean(address?.is_default));
  const [errors, setErrors] = useState<FormErrors>({});
  const [problem, setProblem] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const node = useRef<HTMLFormElement>(null);
  const props = {
    form,
    errors,
    onChange: (changes: Partial<CheckoutForm>) => {
      setForm((shown) => ({ ...shown, ...changes }));
      setErrors((shown) => Object.fromEntries(Object.entries(shown).filter(([field]) => !(field in changes))));
    }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    // An address has no email and no terms, so those two checks always pass.
    const complete = { ...form, email: "a@b.cd", termsAccepted: true };
    const found = { ...checkPersonal(complete), ...checkDelivery(complete, false) };
    setErrors(found);
    setProblem("");
    if (Object.keys(found).length) {
      setProblem("Please check the marked fields.");
      const fields = [...(node.current?.querySelectorAll<HTMLElement>("[name]") ?? [])];
      return fields.find((field) => field.getAttribute("name")! in found)?.focus();
    }
    setIsSaving(true);
    try {
      const body = { ...toAddress(form, customer.id), label, is_default: isDefault };
      if (address) await ApiService.updateCustomerAddress(address.id, body);
      else await ApiService.createCustomerAddress(body);
      toast.success(address ? "Address updated" : "Address saved");
      onSaved();
    } catch (error) {
      setProblem(messageOf(error, "Failed to save address"));
      setIsSaving(false);
    }
  };

  return (
    <Dialog label={address ? "Edit Address" : "New address"} onClose={isSaving ? () => {} : onClose} className="max-w-2xl">
      <form ref={node} onSubmit={save} noValidate className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{address ? "Edit Address" : "New address"}</h2>
          <button type="button" onClick={onClose} disabled={isSaving} aria-label="Close" className="-mr-2 rounded-full p-2 hover:bg-gray-100"><X className="h-5 w-5" aria-hidden /></button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="label" className="block text-sm font-semibold text-gray-900 mb-2">Label</label>
            <input id="label" value={label} maxLength={40} onChange={(event) => setLabel(event.target.value)} placeholder="Home, Office" className={inputStyle} />
          </div>
          <Field {...props} name="firstName" label="First Name" autoComplete="given-name" required />
          <Field {...props} name="lastName" label="Last Name" autoComplete="family-name" required />
          <Field {...props} name="phone" type="tel" label="Phone" autoComplete="tel" maxLength={20} onBlur={() => props.onChange({ phone: formatPhone(form.phone) })} required />
          <Field {...props} name="street" label="Street" autoComplete="address-line1" required />
          <Field {...props} name="houseNumber" label="House" maxLength={20} />
          <Field {...props} name="apartment" label="Apartment" maxLength={40} />
          <Field {...props} name="postalCode" label="Postal Code" autoComplete="postal-code" maxLength={12} required />
          <Field {...props} name="city" label="City" autoComplete="address-level2" required />
          <Field {...props} name="region" label="Province" autoComplete="address-level1" />
          <Field {...props} name="country" label="Country" options={COUNTRIES.includes(form.country) ? COUNTRIES : [form.country, ...COUNTRIES]} required />
        </div>
        {problem && <p role="alert" className="text-sm text-red-700">{problem}</p>}
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={isDefault} onChange={(event) => setIsDefault(event.target.checked)} className="accent-[#266000]" />
          Set as default
        </label>
        <button type="submit" disabled={isSaving} className={`${mainButton} w-full sm:w-auto`}>
          {isSaving ? "Saving..." : address ? "Update Address" : "Save Address"}
        </button>
      </form>
    </Dialog>
  );
}

export default function AddressesTab({ customer }: { customer: Customer }) {
  const { value: addresses, hasFailed, reload } = useMine<SavedAddress[]>(useCallback(() => ApiService.getCustomerAddresses(customer.id), [customer.id]));
  // An address that is changed, "new", or null when the form is closed.
  const [editing, setEditing] = useState<SavedAddress | "new" | null>(null);
  const [deleting, setDeleting] = useState<SavedAddress | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const run = async (work: () => Promise<unknown>, done: string, failed: string) => {
    setIsBusy(true);
    try {
      await work();
      toast.success(done);
      reload();
    } catch (problem) {
      toast.error(messageOf(problem, failed));
    } finally {
      setIsBusy(false);
      setDeleting(null);
    }
  };

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-gray-900">Shipping Addresses</h2>
        <button type="button" onClick={() => setEditing("new")} className={mainButton}>Add New Address</button>
      </div>
      {editing && (
        <AddressForm
          customer={customer}
          address={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
      {hasFailed && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          We could not load your addresses. <button type="button" onClick={reload} className="font-semibold underline">Try again</button>
        </p>
      )}
      {!addresses && !hasFailed && <div role="status" className="skeleton h-40"><span className="sr-only">Loading addresses</span></div>}
      {addresses?.length === 0 && <EmptyState icon={MapPin} title="No addresses yet." text="Save an address once, and choose it with one click when you order." />}
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {addresses?.map((address) => {
          const name = address.label || "Address";
          return (
            <li key={address.id} className={`${card} flex flex-col p-5 ${address.is_default ? "ring-1 ring-[#266000]" : ""}`}>
              <div className="mb-3 flex items-start justify-between gap-3">
                <h3 className="min-w-0 break-words font-bold text-gray-900">{name}</h3>
                {address.is_default && <span className="rounded-full bg-[#266000]/10 px-2.5 py-1 text-xs font-semibold text-[#266000]">Default</span>}
              </div>
              <AddressLines address={address} />
              <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-5 text-sm font-semibold">
                <button type="button" aria-label={`Edit ${name}`} onClick={() => setEditing(address)} className="text-[#266000] hover:underline">Edit</button>
                {!address.is_default && (
                  <button
                    type="button"
                    disabled={isBusy}
                    aria-label={`Set ${name} as default`}
                    onClick={() => void run(() => ApiService.setDefaultCustomerAddress(address.id, customer.id), "Default address changed", "Failed to change the default address")}
                    className="text-gray-900 hover:underline"
                  >
                    Set as Default
                  </button>
                )}
                <button type="button" aria-label={`Delete ${name}`} onClick={() => setDeleting(address)} className="text-red-700 hover:underline">Delete</button>
              </div>
            </li>
          );
        })}
      </ul>
      {deleting && (
        <ConfirmDialog
          title="Delete this address?"
          text="This action cannot be undone."
          action="Delete"
          isDangerous
          busy={isBusy}
          onClose={() => setDeleting(null)}
          onConfirm={() => void run(() => ApiService.deleteCustomerAddress(deleting.id, customer.id), "Address deleted", "Failed to delete address")}
        />
      )}
    </section>
  );
}
