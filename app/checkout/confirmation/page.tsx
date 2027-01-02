"use client";

import { CheckCircle, Clock, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import ReviewPopup from "@/components/orders/ReviewPopup";
import { useCart } from "@/contexts/CartContext";
import ApiService from "@/lib/api";
import { fromOrderItem } from "@/lib/cart";
import { formatCurrency } from "@/lib/currency";
import { clearOrderRequest } from "@/lib/orderRequest";
import { isPaymentFailed, orderOutcome } from "@/lib/orders";
import { takeCartOrder } from "@/lib/payment";

const CHECKS = 9;
const WAIT_MS = 2000;

const Page = ({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children?: ReactNode }) => (
  <main className="min-h-[70vh] bg-white">
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-10 md:py-14">
      <div className="bg-white border border-gray-200 rounded-3xl p-6 md:p-10 flex flex-col items-center gap-4 text-center">
        {icon}
        <div role="status">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{title}</h1>
          <p className="text-sm text-gray-600 mt-2">{text}</p>
        </div>
        {children}
      </div>
    </div>
  </main>
);

const Mark = ({ className, children }: { className: string; children: ReactNode }) => (
  <div className={`w-20 h-20 border-2 border-black rounded-full flex items-center justify-center ${className}`}>{children}</div>
);
const Waiting = () => (
  <Page
    icon={<Mark className="bg-gray-50"><Loader2 className="h-8 w-8 text-[#266000] animate-spin" aria-hidden /></Mark>}
    title="Confirming payment"
    text="Please wait while we finalize your order."
  />
);
const dark = "bg-black text-white px-5 py-2 rounded-xl text-sm font-semibold";
const light = "bg-white border border-gray-300 text-gray-900 px-5 py-2 rounded-xl text-sm font-semibold";

function Confirmation() {
  const orderId = Number(useSearchParams().get("orderId"));
  const router = useRouter();
  const { addMany, clearCart, cartItems, isLoaded } = useCart();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState("");
  const [isWaiting, setIsWaiting] = useState(true);
  const [isReviewOpen, setIsReviewOpen] = useState(true);
  const [round, setRound] = useState(0);
  const outcome = order ? orderOutcome(order) : null;

  // The bank tells the backend when it is paid, which can be a moment later than the buyer comes back.
  useEffect(() => {
    let isWanted = true;
    let timer: ReturnType<typeof setTimeout>;
    const check = async (turn: number) => {
      try {
        // The first and the last time the backend asks the bank itself.
        if (turn === 1 || turn === CHECKS) await ApiService.getWorldlineCheckoutStatus(orderId).catch(() => null);
        const found = await ApiService.getOrderById(orderId);
        if (!isWanted) return;
        if (!found) throw new Error("not found");
        setOrder(found);
        setError("");
        if (orderOutcome(found) !== "unpaid" || turn >= CHECKS) return setIsWaiting(false);
      } catch {
        if (!isWanted) return;
        if (turn >= 3) {
          setError("We could not open this order. Please try again or contact us.");
          return setIsWaiting(false);
        }
      }
      timer = setTimeout(() => void check(turn + 1), WAIT_MS);
    };
    if (orderId > 0) void check(1);
    return () => {
      isWanted = false;
      clearTimeout(timer);
    };
  }, [orderId, round]);

  const refill = useCallback(() => {
    const left = addMany(order.items.map(fromOrderItem));
    if (left.length) toast.info("Not everything could be put back in your cart", { description: left.join(", ") });
  }, [addMany, order]);

  useEffect(() => {
    if (!isLoaded || !outcome || outcome === "unpaid") return;
    clearOrderRequest();
    const isFromCart = takeCartOrder(orderId);
    if (outcome === "done" && isFromCart) clearCart();
    if (outcome === "cancelled" && isFromCart && !cartItems.length) refill();
  }, [isLoaded, outcome, orderId, clearCart, cartItems.length, refill]);

  // "Back" from here would open the payment page again. It goes to the orders instead.
  useEffect(() => {
    if (outcome !== "done") return;
    const toOrder = () => router.replace(`/orders/${orderId}`);
    window.history.pushState(null, "", window.location.href);
    window.addEventListener("popstate", toOrder);
    return () => window.removeEventListener("popstate", toOrder);
  }, [outcome, orderId, router]);

  const warning = <Mark className="bg-red-50"><span className="text-red-700 text-2xl font-bold" aria-hidden>!</span></Mark>;
  const home = <Link href="/" className={light}>Continue Shopping</Link>;

  if (!(orderId > 0)) {
    return <Page icon={warning} title="We hit a problem" text="This link has no order number.">{home}</Page>;
  }
  if (isWaiting && (!order || outcome === "unpaid")) return <Waiting />;
  if (error || !order) {
    return (
      <Page icon={warning} title="We hit a problem" text={error}>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => {
              setIsWaiting(true);
              setRound(round + 1);
            }}
            className={dark}
          >
            Retry
          </button>
          {home}
        </div>
      </Page>
    );
  }

  const facts = (
    <div className="text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3">
      <div>Order: <strong data-testid="order-number">{order.order_code || order.order_number || orderId}</strong></div>
      <div>Total: <strong>{formatCurrency(Number(order.total_amount) || 0)}</strong></div>
    </div>
  );
  if (outcome === "cancelled") {
    return (
      <Page
        icon={warning}
        title={isPaymentFailed(order) ? "Payment Failed" : "Order Cancelled"}
        text={
          isPaymentFailed(order)
            ? "Your payment did not go through, so nothing was ordered. Your products are still in your cart, and you can try again."
            : "This order was cancelled and nothing was ordered. You can place a new order or contact us if you did not expect this."
        }
      >
        {facts}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/cart" className={dark}>Back to Cart</Link>
          {home}
        </div>
      </Page>
    );
  }
  if (outcome === "unpaid") {
    return (
      <Page
        icon={<Mark className="bg-yellow-50"><Clock className="h-9 w-9 text-yellow-800" aria-hidden /></Mark>}
        title="Payment Pending"
        text="Your order is saved, but we have not received your payment yet. If you just paid, it will update shortly."
      >
        {facts}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link href={`/checkout?orderId=${orderId}`} className={dark}>Retry Payment</Link>
          {home}
        </div>
      </Page>
    );
  }
  return (
    <Page
      icon={<Mark className="bg-[#266000]"><CheckCircle className="h-10 w-10 text-white" aria-hidden /></Mark>}
      title="Order Confirmed"
      text="Thank you for your purchase."
    >
      {facts}
      {isReviewOpen && order.items?.length > 0 && <ReviewPopup order={order} onClose={() => setIsReviewOpen(false)} />}
      <div className="flex flex-col sm:flex-row gap-3">
        <Link href={`/orders/${orderId}`} className={dark}>View Order</Link>
        {home}
      </div>
    </Page>
  );
}

export default function ConfirmationPage() {
  return (
    <Suspense fallback={<Waiting />}>
      <Confirmation />
    </Suspense>
  );
}
