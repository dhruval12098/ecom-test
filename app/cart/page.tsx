"use client";

import { ArrowLeft, Package, Shield, ShoppingCart, Truck, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import CartLines from "@/components/cart/CartLines";
import CartSummary from "@/components/cart/CartSummary";
import Dialog from "@/components/ui/Dialog";
import { useCart } from "@/contexts/CartContext";
import { formatCurrency } from "@/lib/currency";
import { toQuoteItems, useQuote, withQuote } from "@/lib/quote";

const Benefit = ({ icon: Icon, title, text }: { icon: typeof Truck; title: string; text: string }) => (
  <li className="flex items-center gap-2.5">
    <span className="w-9 h-9 bg-white border border-black rounded-full flex items-center justify-center shrink-0">
      <Icon className="h-5 w-5 text-[#266000]" aria-hidden />
    </span>
    <span>
      <span className="block font-bold text-gray-900 text-xs md:text-sm">{title}</span>
      <span className="block text-gray-600 text-xs">{text}</span>
    </span>
  </li>
);

const EmptyCart = () => (
  <section className="w-full py-12 md:py-20">
    <div className="max-w-2xl mx-auto px-4 md:px-6">
      <div className="bg-white border border-black rounded-2xl md:rounded-3xl p-8 md:p-16 text-center">
        <div className="w-20 h-20 md:w-24 md:h-24 bg-gray-50 border border-black rounded-full flex items-center justify-center mx-auto mb-6">
          <ShoppingCart className="h-10 w-10 md:h-12 md:w-12 text-gray-400" aria-hidden />
        </div>
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">Your cart is empty</h2>
        <p className="text-gray-600 mb-6 md:mb-8 text-base md:text-lg">
          Looks like you haven&apos;t added anything to your cart yet. Start shopping to fill it up!
        </p>
        <Link
          href="/"
          className="inline-block bg-yellow-500 hover:bg-yellow-600 text-gray-900 px-6 md:px-8 py-3 md:py-4 rounded-xl font-bold text-sm md:text-base transition-colors"
        >
          Start Shopping
        </Link>
      </div>
    </div>
  </section>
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
      <button type="button" onClick={() => void ask().catch(() => {})} className="mt-3 rounded-lg bg-black px-4 py-2 font-semibold text-white hover:bg-gray-900">
        Try again
      </button>
    </div>
  ) : (
    <div role="status" className="h-64 animate-pulse rounded-xl bg-gray-100"><span className="sr-only">Working out the total</span></div>
  );

  return (
    <main className="min-h-screen bg-white pb-20 lg:pb-0">
      <section className="w-full bg-white border-b border-gray-200">
        <div className="max-w-[1400px] mx-auto px-5 md:px-10 lg:px-12 py-6 md:py-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-gray-900">Shopping Cart</h1>
            <p className="text-gray-600 mt-1 text-sm md:text-base" role="status">
              {isLoaded ? `${count} ${count === 1 ? "item" : "items"} in your cart` : "Loading your cart"}
            </p>
          </div>
          <Link href="/" className="hidden md:flex items-center gap-2 text-[#266000] hover:text-[#1a4500] font-semibold transition-colors">
            <ArrowLeft className="h-5 w-5" aria-hidden />
            Continue Shopping
          </Link>
        </div>
      </section>

      {isLoaded && !items.length && <EmptyCart />}
      {items.length > 0 && (
        <section className="w-full py-6 md:py-10">
          <div className="max-w-[1400px] mx-auto px-5 md:px-10 lg:px-12 grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-7">
            <div className="lg:col-span-2 space-y-3 md:space-y-4 min-w-0">
              <ul className="bg-gray-50 border border-black rounded-2xl p-3 md:p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 md:gap-3">
                <Benefit
                  icon={Truck}
                  title="Free Shipping"
                  text={freeFrom ? `On orders above ${formatCurrency(freeFrom)}` : freeFrom === 0 ? "On all orders" : "Depends on your area"}
                />
                <Benefit icon={Package} title="Fresh Products" text="100% Quality guarantee" />
                <Benefit icon={Shield} title="Secure Payment" text="Safe & encrypted" />
              </ul>
              {notCounted.length > 0 && (
                <p className="bg-amber-50 border border-amber-300 rounded-2xl p-3 md:p-4 text-amber-900 text-xs md:text-sm">
                  <strong>Free shipping notice:</strong> Items in {notCounted.join(", ")} are excluded from the free shipping threshold.
                </p>
              )}
              <CartLines items={items} />
            </div>
            <aside aria-label="Order summary" className="hidden lg:block">
              <div className="bg-white border border-black rounded-2xl p-5 sticky top-24">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h2>
                {summary}
              </div>
            </aside>
          </div>

          <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-black px-4 py-3 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-gray-600">Total</div>
              <div className="text-lg font-bold text-gray-900">{quote ? formatCurrency(quote.totals.total_amount) : "..."}</div>
            </div>
            <button
              type="button"
              onClick={() => setIsSummaryOpen(true)}
              className="bg-yellow-500 hover:bg-yellow-600 text-gray-900 px-6 py-2.5 rounded-xl font-semibold text-sm"
            >
              View Summary
            </button>
          </div>
          {isSummaryOpen && (
            <Dialog
              label="Order summary"
              onClose={() => setIsSummaryOpen(false)}
              className="m-0 h-dvh max-h-none w-screen max-w-none rounded-none border-0 lg:hidden"
            >
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-gray-900">Order Summary</h2>
                  <button type="button" onClick={() => setIsSummaryOpen(false)} aria-label="Close summary" className="p-2 rounded-lg hover:bg-gray-100">
                    <X className="h-5 w-5" aria-hidden />
                  </button>
                </div>
                {summary}
              </div>
            </Dialog>
          )}
        </section>
      )}
    </main>
  );
}
