"use client";

import { ArrowLeft, Package, Shield, ShoppingCart, Truck, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import CartLines from "@/components/cart/CartLines";
import CartSummary from "@/components/cart/CartSummary";
import Dialog from "@/components/ui/Dialog";
import EmptyState from "@/components/ui/EmptyState";
import { card, mainButton, plainButton, textLink } from "@/components/ui/styles";
import { useCart } from "@/contexts/CartContext";
import { formatCurrency } from "@/lib/currency";
import { toQuoteItems, useQuote, withQuote } from "@/lib/quote";

const Benefit = ({ icon: Icon, title, text }: { icon: typeof Truck; title: string; text: string }) => (
  <li className="flex items-center gap-3">
    <Icon className="h-5 w-5 shrink-0 text-[#266000]" aria-hidden />
    <span className="text-sm">
      <span className="block font-semibold text-gray-900">{title}</span>
      <span className="block text-xs text-gray-600">{text}</span>
    </span>
  </li>
);

export default function CartPage() {
  const { cartItems, isLoaded, getTotalItems } = useCart();
  const [checked, setChecked] = useState("");
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const request = useMemo(
    () => ({ items: toQuoteItems(cartItems), address: checked ? { address_postal_code: checked } : null }),
    [cartItems, checked]
  );
  const { quote, ask, isCurrent, hasFailed } = useQuote(request);
  const items = useMemo(() => withQuote(cartItems, quote), [cartItems, quote]);
  const count = getTotalItems();
  const freeFrom = quote?.delivery?.free_from;
  const notCounted = quote?.delivery?.not_counted ?? [];

  const check = (postalCode: string) => {
    if (postalCode !== checked) return setChecked(postalCode);
    void ask().catch(() => toast.error("Could not check the delivery area. Please try again."));
  };

  const summary = quote ? (
    <CartSummary quote={quote} checked={checked} busy={!isCurrent && !hasFailed} onCheck={check} />
  ) : hasFailed ? (
    <div role="alert" className="text-sm text-gray-700">
      <p>We could not work out the total. Please check your connection.</p>
      <button type="button" onClick={() => void ask().catch(() => {})} className={`${plainButton} mt-3`}>
        Try again
      </button>
    </div>
  ) : (
    <div role="status" className="skeleton h-64"><span className="sr-only">Working out the total</span></div>
  );

  return (
    <main className="min-h-screen bg-gray-50 pb-28 pt-6 md:pt-10 lg:pb-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">Shopping Cart</h1>
            <p className="mt-1 text-sm text-gray-600" role="status">
              {isLoaded ? `${count} ${count === 1 ? "item" : "items"} in your cart` : "Loading your cart"}
            </p>
          </div>
          <Link href="/" className={`${textLink} hidden items-center gap-2 text-sm md:flex`}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Continue Shopping
          </Link>
        </div>

        {!isLoaded && <div className="skeleton h-72" aria-hidden />}
        {isLoaded && !items.length && (
          <EmptyState icon={ShoppingCart} title="Your cart is empty" text="Looks like you haven't added anything to your cart yet. Start shopping to fill it up!" action="Start Shopping" />
        )}
        {items.length > 0 && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
            <div className="min-w-0 space-y-4">
              {notCounted.length > 0 && (
                <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <strong>Free shipping notice:</strong> Items in {notCounted.join(", ")} are excluded from the free shipping threshold.
                </p>
              )}
              <CartLines items={items} />
              <ul className="grid grid-cols-1 gap-4 px-1 py-2 sm:grid-cols-3">
                <Benefit
                  icon={Truck}
                  title="Free Shipping"
                  text={freeFrom ? `On orders above ${formatCurrency(freeFrom)}` : freeFrom === 0 ? "On all orders" : "Depends on your area"}
                />
                <Benefit icon={Package} title="Fresh Products" text="100% Quality guarantee" />
                <Benefit icon={Shield} title="Secure Payment" text="Safe & encrypted" />
              </ul>
            </div>
            <aside aria-label="Order summary" className={`${card} sticky top-24 hidden p-6 lg:block`}>
              <h2 className="mb-5 text-lg font-bold text-gray-900">Order Summary</h2>
              {summary}
            </aside>
          </div>
        )}
      </div>

      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-gray-200 bg-white px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] lg:hidden">
          <div>
            <div className="text-xs text-gray-600">Total</div>
            <div className="text-lg font-bold tabular-nums text-gray-900">{quote ? formatCurrency(quote.totals.total_amount) : "..."}</div>
          </div>
          <button type="button" onClick={() => setIsSummaryOpen(true)} className={`${mainButton} px-7 py-3`}>View Summary</button>
        </div>
      )}
      {items.length > 0 && isSummaryOpen && (
        <Dialog
          label="Order summary"
          onClose={() => setIsSummaryOpen(false)}
          className="mx-0 mb-0 mt-auto max-h-[92dvh] w-screen max-w-none rounded-b-none rounded-t-3xl border-0 lg:hidden"
        >
          <div className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Order Summary</h2>
              <button type="button" onClick={() => setIsSummaryOpen(false)} aria-label="Close summary" className="-mr-2 rounded-full p-2 hover:bg-gray-100">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            {summary}
          </div>
        </Dialog>
      )}
    </main>
  );
}
