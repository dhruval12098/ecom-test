"use client";

import { CreditCard, Shield } from "lucide-react";
import Link from "next/link";
import { type FormEvent, type ReactNode, useId, useState } from "react";
import { formatCurrency } from "@/lib/currency";
import { mainButton, plainButton } from "@/components/ui/styles";
import type { Quote } from "@/lib/quote";
import PriceLines, { FreeDeliveryBar, TotalLine } from "./PriceLines";

const Warning = ({ title, children, moreProducts = false }: { title: string; children: ReactNode; moreProducts?: boolean }) => (
  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
    <p className="text-sm font-semibold text-amber-900">{title}</p>
    <p className="mt-1 text-sm text-amber-900">{children}</p>
    {moreProducts && (
      <Link href="/" className={`${plainButton} mt-3`}>
        Add more products
      </Link>
    )}
  </div>
);

/** Asks for the postal code, because the delivery fee depends on it. */
function DeliveryCheck({ quote, checked, busy, onCheck }: { quote: Quote; checked: string; busy: boolean; onCheck: (postalCode: string) => void }) {
  const id = useId();
  const [postalCode, setPostalCode] = useState(checked);
  const [error, setError] = useState("");
  const { delivery } = quote;
  const isAnswered = Boolean(checked) && checked === postalCode.trim() && Boolean(delivery) && !busy;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const code = postalCode.trim();
    setError(code.length < 3 ? "Please enter a valid postal code." : "");
    if (code.length >= 3) onCheck(code);
  };

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-gray-900">Check delivery & free shipping</label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          name="postalCode"
          autoComplete="postal-code"
          maxLength={12}
          value={postalCode}
          onChange={(event) => setPostalCode(event.target.value)}
          placeholder="Enter postal code"
          aria-describedby={`${id}-answer`}
          className="w-full min-w-0 rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#266000] focus:outline-none focus:ring-1 focus:ring-[#266000]"
        />
        <button
          type="submit"
          disabled={busy}
          className={plainButton}
        >
          {busy ? "Checking..." : "Check"}
        </button>
      </div>
      <div id={`${id}-answer`} role="status" className="text-xs">
        {error && <p className="mt-2 text-red-700">{error}</p>}
        {!error && isAnswered && !delivery?.allowed && <p className="mt-2 text-red-700">Delivery not available for this postal code.</p>}
        {!error && isAnswered && delivery?.allowed && (
          <p className="mt-2 text-gray-600">
            {delivery.free_from === null ? "We deliver to your area." : `Free shipping above ${formatCurrency(delivery.free_from)} for your area.`}
          </p>
        )}
      </div>
    </form>
  );
}

/** Used next to the cart on a computer and as a full screen on a phone. */
export default function CartSummary({ quote, checked, busy, onCheck }: { quote: Quote; checked: string; busy: boolean; onCheck: (postalCode: string) => void }) {
  const { delivery, is_mixed: isMixed, is_pickup: isPickup } = quote;
  const count = quote.items.filter((item) => item.available).reduce((sum, item) => sum + item.quantity, 0);
  const isBelowMinimum = Boolean(delivery?.allowed && delivery.missing_for_minimum);
  const tooMany = quote.items.find((item) => item.available && item.problem);

  // The first thing that still has to be done before this cart can be ordered.
  const blocked = !count
    ? "No in-stock items to checkout"
    : isMixed
      ? "Meals must be ordered separately"
      : tooMany
        ? "Please correct the marked items"
        : !isPickup && !delivery?.allowed
          ? "Validate delivery to continue"
          : isBelowMinimum
            ? "Minimum order not met"
            : null;

  return (
    <div className="space-y-5">
      <div>
        {isMixed ? (
          <>
            <p className="mb-1 text-sm font-semibold text-gray-900">Meals must be ordered separately</p>
            <p className="text-sm text-gray-600">
              Meals are pickup-only and can’t be combined with delivery items. Please remove items from one type and try again.
            </p>
          </>
        ) : isPickup ? (
          <>
            <p className="mb-1 text-sm font-semibold text-gray-900">Pickup-only order</p>
            <p className="text-sm text-gray-600">Meals are pickup-only. No delivery validation or shipping fee will be applied.</p>
          </>
        ) : (
          <DeliveryCheck quote={quote} checked={checked} busy={busy} onCheck={onCheck} />
        )}
      </div>

      <PriceLines quote={quote} subtotalLabel={`Subtotal (${count} ${count === 1 ? "item" : "items"})`} />
      <FreeDeliveryBar quote={quote} />
      <TotalLine quote={quote} />

      {!count && (
        <Warning title="No in-stock items to checkout" moreProducts>
          Remove out-of-stock products or add available products to continue.
        </Warning>
      )}
      {tooMany && <Warning title="Not everything can be ordered">{tooMany.problem}</Warning>}
      {count > 0 && !isMixed && !isPickup && !delivery && (
        <Warning title="Delivery check required">Enter your postal code and click Check to validate delivery area before checkout.</Warning>
      )}
      {isBelowMinimum && (
        <Warning title="Minimum order amount not met" moreProducts>
          Minimum order for your area is {formatCurrency(delivery?.minimum ?? 0)}. Add {formatCurrency(delivery?.missing_for_minimum ?? 0)} more to continue.
        </Warning>
      )}

      {blocked ? (
        <button type="button" disabled className="w-full cursor-not-allowed rounded-xl bg-gray-100 px-4 py-3.5 text-sm font-semibold text-gray-600">
          {blocked}
        </button>
      ) : (
        <Link
          href="/checkout"
          className={`${mainButton} w-full py-3.5`}
        >
          Proceed to Checkout
        </Link>
      )}
      <Link href="/" className="block text-center text-sm font-semibold text-gray-700 underline-offset-4 hover:text-gray-900 hover:underline">
        Continue Shopping
      </Link>

      <div className="border-t border-gray-200 pt-5">
        <h3 className="mb-3 text-sm font-semibold text-gray-900">We Accept</h3>
        <ul className="flex flex-wrap gap-2 text-xs font-bold">
          {[["Visa", "text-[#1A1F71]"], ["Mastercard", "text-[#b3001b]"], ["Bancontact", "text-[#005498]"]].map(([name, color]) => (
            <li key={name} className={`h-8 px-2 bg-white border border-gray-200 rounded-md flex items-center ${color}`}>{name}</li>
          ))}
          <li className="h-8 px-2 bg-white border border-gray-200 rounded-md flex items-center gap-1 text-gray-600">
            <CreditCard className="h-4 w-4" aria-hidden />
            Card
          </li>
        </ul>
        <p className="mt-3 flex items-center gap-2 text-xs text-gray-600">
          <Shield className="h-4 w-4 text-[#266000]" aria-hidden />
          Secure checkout powered by SSL encryption
        </p>
      </div>
    </div>
  );
}
