"use client";

import { Building, FileText, MapPin, User } from "lucide-react";
import Link from "next/link";
import { COUNTRIES, type SavedAddress, scheduleLines, type ShopSettings } from "@/lib/checkout";
import { formatCurrency } from "@/lib/currency";
import type { Quote } from "@/lib/quote";
import { Field, type FormProps, pickupPlace, Problem, Schedule, StepButtons, StepCard, Tick } from "./parts";
import { formatPhone } from "@/lib/phone";

export function PersonalStep({ isPickup, ...props }: FormProps & { isPickup: boolean }) {
  return (
    <StepCard icon={User} title="Personal Details">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Field {...props} name="firstName" label="First Name" autoComplete="given-name" required />
        <Field {...props} name="lastName" label="Last Name" autoComplete="family-name" required />
        <Field {...props} name="email" type="email" label="Email Address" autoComplete="email" placeholder="you@example.com" required />
        <Field
          {...props}
          name="phone"
          type="tel"
          label="Phone Number"
          autoComplete="tel"
          maxLength={20}
          placeholder="+32 4XX XX XX XX"
          onBlur={() => props.onChange({ phone: formatPhone(props.form.phone) })}
          required
        />
      </div>
      <StepButtons next={`Continue to ${isPickup ? "Pickup" : "Delivery"}`} />
    </StepCard>
  );
}

function AddressPicker({ addresses, selectedId, onPick, onNew, onEdit }: {
  addresses: SavedAddress[];
  selectedId: number | null;
  onPick: (address: SavedAddress) => void;
  onNew: () => void;
  onEdit: () => void;
}) {
  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 id="address-list" className="text-sm font-semibold text-gray-900">Select Delivery Address</h4>
        <div className="flex items-center gap-3 text-sm font-semibold">
          <button type="button" onClick={onNew} className="text-[#266000] hover:underline">Add New Address</button>
          {selectedId !== null && <button type="button" onClick={onEdit} className="text-gray-700 hover:underline">Edit Selected</button>}
        </div>
      </div>
      <div role="group" aria-labelledby="address-list" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {addresses.map((address) => {
          const isSelected = address.id === selectedId;
          return (
            <button
              key={address.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onPick(address)}
              className={`text-left border rounded-2xl p-4 shadow-sm transition-colors ${isSelected ? "border-[#266000] bg-green-50" : "border-gray-200 bg-white hover:border-[#266000]"}`}
            >
              <span className="flex items-center justify-between mb-2 font-bold text-gray-900 text-sm">
                {address.label || "Address"}
                {address.is_default && (
                  <span className="px-2 py-0.5 text-[10px] font-bold border border-[#266000] text-[#266000] rounded-full">Default</span>
                )}
              </span>
              <span className="block text-xs text-gray-700 space-y-1">
                <span className="block font-semibold">{address.full_name} · {address.phone}</span>
                <span className="block">{[address.street, address.house, address.apartment].filter(Boolean).join(", ")}</span>
                <span className="block">{[address.city, address.region].filter(Boolean).join(", ")} {address.postal_code}</span>
                <span className="block">{address.country}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Why the shop cannot deliver this order here. Only shown once the address is there. */
function AreaProblem({ quote }: { quote: Quote }) {
  const { delivery } = quote;
  if (!delivery) return null;
  if (!delivery.allowed) return <Problem title="Delivery Unavailable">Delivery is not available in your area.</Problem>;
  if (!delivery.missing_for_minimum) return null;
  return (
    <Problem title="Minimum order amount not met">
      <p>
        Minimum order for your area is {formatCurrency(delivery.minimum ?? 0)}. Add {formatCurrency(delivery.missing_for_minimum)} more to continue.
      </p>
      <Link href="/" className="mt-3 inline-flex items-center rounded-lg bg-black px-4 py-2 font-semibold text-white hover:bg-gray-900">Add more products</Link>
    </Problem>
  );
}

export function DeliveryStep({ isPickup, settings, quote, isChecking, canSaveAddress, picker, onBack, ...props }: FormProps & {
  isPickup: boolean;
  settings: ShopSettings;
  /** The overview for exactly this address, or null while it is still being typed. */
  quote: Quote | null;
  isChecking: boolean;
  canSaveAddress: boolean;
  picker: Parameters<typeof AddressPicker>[0] | null;
  onBack: () => void;
}) {
  const isTyping = !picker || picker.selectedId === null;
  return (
    <StepCard icon={MapPin} title={isPickup ? "Pickup Details" : "Delivery Details"}>
      <section className="mb-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Building className="h-4 w-4 text-[#266000]" aria-hidden />
          {isPickup ? "Pickup Location" : "Delivery Address"}
        </h3>
        {isPickup ? (
          <>
            <p className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              Meals are pickup-only. No delivery validation or shipping fee will be applied.
            </p>
            <p className="rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700 break-words">{pickupPlace(settings)}</p>
          </>
        ) : (
          <>
            {picker && <AddressPicker {...picker} />}
            {isTyping && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field {...props} name="street" label="Street Name" autoComplete="address-line1" placeholder="Street name" wide required />
                <Field {...props} name="houseNumber" label="House/Building Number" maxLength={20} placeholder="123" />
                <Field {...props} name="apartment" label="Apartment/Floor (Optional)" maxLength={40} placeholder="Apt 4B" />
                <Field {...props} name="postalCode" label="Postal/ZIP Code" autoComplete="postal-code" maxLength={12} placeholder="9000" required />
                <Field {...props} name="city" label="City" autoComplete="address-level2" placeholder="Gent" required />
                <Field {...props} name="region" label="Province" autoComplete="address-level1" placeholder="East Flanders" />
                <Field
                  {...props}
                  name="country"
                  label="Country"
                  autoComplete="country-name"
                  options={COUNTRIES.includes(props.form.country) ? COUNTRIES : [props.form.country, ...COUNTRIES]}
                  required
                />
              </div>
            )}
          </>
        )}
      </section>

      <section className="mb-6">
        <Tick {...props} name="hasBusiness" className="font-semibold text-gray-900">Add business details (optional)</Tick>
        {props.form.hasBusiness && (
          <>
            <h3 className="text-lg font-bold text-gray-900 my-4 flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#266000]" aria-hidden />
              Business Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field {...props} name="company" label="Company Name" autoComplete="organization" placeholder="Your company" />
              <Field {...props} name="vatNumber" label="VAT/Tax ID Number" maxLength={30} placeholder="BE0123456789" />
            </div>
          </>
        )}
      </section>

      {!isPickup && <Schedule lines={scheduleLines(settings)} />}

      <div className="mb-6">
        <Field
          {...props}
          name="deliveryNotes"
          label={isPickup ? "Remarks (Optional)" : "Delivery Instructions (Optional)"}
          lines={3}
          maxLength={1000}
          placeholder={isPickup ? "e.g., When you will pick it up" : "e.g., Leave at door, Call before delivery"}
        />
      </div>

      <div className="mb-6 space-y-3 bg-gray-50 border border-gray-200 shadow-sm rounded-xl p-4">
        <Tick {...props} name="termsAccepted">
          I accept the{" "}
          <a href="/terms-and-conditions" target="_blank" className="text-[#266000] font-semibold underline">Terms & Conditions</a> and{" "}
          <a href="/privacy-policy" target="_blank" className="text-[#266000] font-semibold underline">Privacy Policy</a> *
        </Tick>
        <Tick {...props} name="marketingConsent">
          I agree to receive marketing communications and special offers (you can unsubscribe anytime)
        </Tick>
        {canSaveAddress && !isPickup && isTyping && <Tick {...props} name="saveAddress">Save this address for future orders</Tick>}
      </div>

      <StepButtons back="Back to Personal" onBack={onBack} next={isChecking ? "Checking delivery..." : "Continue to Review"} disabled={isChecking} />
      {quote && !isPickup && <AreaProblem quote={quote} />}
    </StepCard>
  );
}
