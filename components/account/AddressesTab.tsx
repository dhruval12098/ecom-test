"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Field, inputStyle } from "@/components/checkout/parts";
import { ConfirmDialog } from "@/components/ui/Dialog";
import ApiService from "@/lib/api";
import { checkDelivery, checkPersonal, type CheckoutForm, COUNTRIES, EMPTY_FORM, type FormErrors, fromAddress, fromProfile, type SavedAddress, toAddress } from "@/lib/checkout";
import { formatPhone } from "@/lib/phone";
import type { Customer } from "./useCustomer";

const messageOf = (error: unknown, other: string) => (error instanceof Error && error.message) || other;

function AddressForm({ customer, address, onSaved }: { customer: Customer; address: SavedAddress | null; onSaved: () => void }) {
  const [form, setForm] = useState<CheckoutForm>(() => (address ? fromAddress(address, EMPTY_FORM) : fromProfile(customer, EMPTY_FORM)));
  const [label, setLabel] = useState(address?.label || "");
  const [isDefault, setIsDefault] = useState(Boolean(address?.is_default));
  const [errors, setErrors] = useState<FormErrors>({});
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
    if (Object.keys(found).length) {
      toast.warning("Please check the form", { description: Object.values(found)[0] });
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
      toast.error(messageOf(error, "Failed to save address"));
      setIsSaving(false);
    }
  };

  return (
    <form ref={node} onSubmit={save} noValidate className="mb-6 sm:mb-8 bg-gray-50 border border-gray-200 rounded-2xl p-4 sm:p-6 space-y-4">
      <h3 className="text-sm font-semibold text-gray-900">{address ? "Edit Address" : "Add New Address"}</h3>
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
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={isDefault} onChange={(event) => setIsDefault(event.target.checked)} className="accent-[#266000]" />
        Set as default
      </label>
      <button type="submit" disabled={isSaving} className="bg-black text-white px-5 sm:px-6 py-2 rounded-lg font-semibold text-sm sm:text-base hover:bg-gray-900 disabled:opacity-70">
        {isSaving ? "Saving..." : address ? "Update Address" : "Save Address"}
      </button>
    </form>
  );
}

export default function AddressesTab({ customer }: { customer: Customer }) {
  const [addresses, setAddresses] = useState<SavedAddress[] | null>(null);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);
  // An address that is changed, "new", or null when the form is closed.
  const [editing, setEditing] = useState<SavedAddress | "new" | null>(null);
  const [deleting, setDeleting] = useState<SavedAddress | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const reload = () => setRound((count) => count + 1);

  useEffect(() => {
    let isWanted = true;
    ApiService.getCustomerAddresses(customer.id).then(
      (found) => {
        if (!isWanted) return;
        setAddresses(found);
        setError("");
      },
      (problem) => isWanted && setError(messageOf(problem, "Failed to load addresses"))
    );
    return () => {
      isWanted = false;
    };
  }, [customer.id, round]);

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
    <section className="bg-white border border-black rounded-2xl p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Shipping Addresses</h2>
        <button
          type="button"
          onClick={() => setEditing(editing ? null : "new")}
          className="bg-yellow-500 hover:bg-yellow-600 text-gray-900 py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl font-bold text-sm sm:text-base transition-colors"
        >
          {editing ? "Close" : "Add New Address"}
        </button>
      </div>
      {editing && (
        <AddressForm
          key={editing === "new" ? "new" : editing.id}
          customer={customer}
          address={editing === "new" ? null : editing}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error} <button type="button" onClick={reload} className="font-semibold underline">Try again</button>
        </p>
      )}
      {!addresses && !error && <div role="status" className="skeleton h-32"><span className="sr-only">Loading addresses</span></div>}
      {addresses?.length === 0 && <p className="text-sm text-gray-600">No addresses yet.</p>}
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {addresses?.map((address) => {
          const name = address.label || "Address";
          return (
            <li key={address.id} className="bg-white border border-black rounded-2xl p-4 sm:p-6 hover:border-[#266000] transition-colors">
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-base sm:text-lg font-bold text-gray-900">{name}</h3>
                {address.is_default && <span className="px-2.5 py-1 border border-[#266000] text-[#266000] text-xs font-bold rounded-full">Default</span>}
              </div>
              <div className="space-y-1 mb-5 text-sm sm:text-base text-gray-700 break-words">
                <p>{address.full_name} · {address.phone}</p>
                <p>{[address.street, address.house, address.apartment].filter(Boolean).join(", ")}</p>
                <p>{[address.city, address.region].filter(Boolean).join(", ")} {address.postal_code}</p>
                <p>{address.country}</p>
              </div>
              <div className="flex flex-wrap gap-4 pt-3 border-t border-gray-200 text-sm font-semibold">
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
          onConfirm={() => {
            if (editing !== "new" && editing?.id === deleting.id) setEditing(null);
            void run(() => ApiService.deleteCustomerAddress(deleting.id, customer.id), "Address deleted", "Failed to delete address");
          }}
        />
      )}
    </section>
  );
}
