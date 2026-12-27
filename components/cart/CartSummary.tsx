"use client";

import { ArrowLeft, CreditCard, Shield } from "lucide-react";
import Link from "next/link";
import { type FormEvent, type ReactNode, useId, useState } from "react";
import { formatCurrency } from "@/lib/currency";
import type { Quote } from "@/lib/quote";
import PriceLines, { FreeDeliveryBar, TotalLine } from "./PriceLines";

const Warning = ({ title, children, moreProducts = false }: { title: string; children: ReactNode; moreProducts?: boolean }) => (
  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
    <p className="text-sm font-semibold text-amber-900">{title}</p>
    <p className="mt-1 text-sm text-amber-900">{children}</p>
    {moreProducts && (
      <Link href="/" className="mt-3 inline-flex items-center justify-center rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-gray-900">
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
      <label htmlFor={id} className="block text-xs font-semibold text-gray-900 mb-2">Check delivery & free shipping</label>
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
          className="w-full rounded-md border border-gray-400 bg-white px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="whitespace-nowrap rounded-md border border-gray-400 bg-white px-3 py-2 text-xs font-semibold text-gray-800 transition-colors hover:bg-gray-50 disabled:opacity-60"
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
    <div className="space-y-4">
      <div className="bg-gray-50 border border-black rounded-xl p-3">
        {isMixed ? (
          <>
            <p className="text-xs font-semibold text-gray-900 mb-2">Meals must be ordered separately</p>
            <p className="text-xs text-gray-700">
              Meals are pickup-only and can’t be combined with delivery items. Please remove items from one type and try again.
            </p>
          </>
        ) : isPickup ? (
          <>
            <p className="text-xs font-semibold text-gray-900 mb-2">Pickup-only order</p>
            <p className="text-xs text-gray-700">Meals are pickup-only. No delivery validation or shipping fee will be applied.</p>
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
        <button type="button" disabled className="w-full bg-gray-200 text-gray-600 py-2.5 px-4 rounded-xl font-semibold text-sm cursor-not-allowed">
          {blocked}
        </button>
      ) : (
        <Link
          href="/checkout"
          className="w-full bg-yellow-500 hover:bg-yellow-600 text-gray-900 py-2.5 px-4 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center"
        >
          Proceed to Checkout
        </Link>
      )}
      <Link
        href="/"
        className="w-full bg-white border border-black hover:border-[#266000] text-gray-900 py-2.5 px-4 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden />
        Continue Shopping
      </Link>

      <div className="pt-4 border-t border-gray-300">
        <h3 className="font-bold text-gray-900 mb-3 text-xs md:text-sm">We Accept</h3>
        <ul className="flex flex-wrap gap-2 text-xs font-bold">
          {[["Visa", "text-[#1A1F71]"], ["Mastercard", "text-[#b3001b]"], ["Bancontact", "text-[#005498]"]].map(([name, color]) => (
            <li key={name} className={`h-8 px-2 bg-white border border-gray-200 rounded-md flex items-center shadow-sm ${color}`}>{name}</li>
          ))}
          <li className="h-8 px-2 bg-white border border-gray-200 rounded-md flex items-center gap-1 shadow-sm text-gray-600">
            <CreditCard className="h-4 w-4" aria-hidden />
            Card
          </li>
        </ul>
        <p className="mt-3 flex items-center gap-2 text-gray-600 text-xs md:text-sm">
          <Shield className="h-4 w-4 text-[#266000]" aria-hidden />
          Secure checkout powered by SSL encryption
        </p>
      </div>
    </div>
  );
}
