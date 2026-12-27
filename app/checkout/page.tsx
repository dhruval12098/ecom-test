"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import Checkout from "@/components/checkout/Checkout";
import FinishPayment from "@/components/checkout/FinishPayment";
import { useCart } from "@/contexts/CartContext";
import { type CartItem, readCart } from "@/lib/cart";

const Loading = () => <main className="min-h-[70vh] flex items-center justify-center text-gray-600"><p role="status">Loading checkout...</p></main>;

/** The one product of the "Buy now" button, kept outside the cart. */
const useBuyNow = (isWanted: boolean) => {
  const [items, setItems] = useState<CartItem[] | null>(null);
  useEffect(() => {
    if (!isWanted) return;
    let saved: string | null = null;
    try {
      saved = sessionStorage.getItem("buyNowItem");
    } catch {
      // Storage is blocked: the page then says that there is nothing to order.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the server cannot read this browser's storage
    setItems(readCart(saved && `[${saved}]`));
  }, [isWanted]);
  return items;
};

function CheckoutPage() {
  const params = useSearchParams();
  const orderId = Number(params.get("orderId"));
  const isBuyNow = params.get("mode") === "buynow";
  const { cartItems, isLoaded, clearCart } = useCart();
  const buyNow = useBuyNow(isBuyNow);
  // The cart is emptied when the order is placed, while the thank-you page still has to show.
  const [ordered, setOrdered] = useState<CartItem[] | null>(null);
  const items = ordered ?? (isBuyNow ? buyNow : isLoaded ? cartItems : null);

  const onOrdered = useCallback(() => {
    setOrdered(items);
    if (isBuyNow) sessionStorage.removeItem("buyNowItem");
    else clearCart();
  }, [items, isBuyNow, clearCart]);

  if (orderId > 0) return <FinishPayment key={orderId} orderId={orderId} />;
  if (!items) return <Loading />;
  if (!items.length) {
    return (
      <main className="min-h-[70vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold text-gray-900">There is nothing to order yet</h1>
        <p className="text-gray-600">Your cart is empty. Add something to it first.</p>
        <Link href="/" className="bg-yellow-500 hover:bg-yellow-600 text-gray-900 px-8 py-3 rounded-xl font-bold transition-colors">Start Shopping</Link>
      </main>
    );
  }
  return <Checkout items={items} isBuyNow={isBuyNow} onOrdered={onOrdered} />;
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <CheckoutPage />
    </Suspense>
  );
}
