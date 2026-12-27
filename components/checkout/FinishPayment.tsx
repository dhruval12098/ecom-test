"use client";

import { CreditCard } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import ApiService from "@/lib/api";
import { formatCurrency } from "@/lib/currency";
import { orderOutcome } from "@/lib/orders";
import { openPaymentPage } from "@/lib/payment";
import { PaymentNotes } from "./PaymentStep";
import { Problem, StepButtons, StepCard } from "./parts";

type Order = {
  id: number;
  order_code?: string | null;
  order_number?: string | null;
  total_amount: number | string;
  items?: Array<{ id: number; product_name: string; variant_name?: string | null; quantity: number; total_price: number | string }>;
};

/** An order that is placed but not paid yet. */
export default function FinishPayment({ orderId }: { orderId: number }) {
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      // Asks the bank first: the payment may just have come through.
      await ApiService.getWorldlineCheckoutStatus(orderId).catch(() => null);
      const found = await ApiService.getOrderById(orderId);
      if (!found) throw new Error("Order not found");
      if (orderOutcome(found) !== "unpaid") return router.replace(`/checkout/confirmation?orderId=${orderId}`);
      setError("");
      setOrder(found);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "We could not load this order.");
    }
  }, [orderId, router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the order is only set after the answer
    void load();
  }, [load]);

  const pay = async () => {
    setIsBusy(true);
    try {
      await openPaymentPage(orderId);
    } catch (problem) {
      setIsBusy(false);
      toast.error("Payment could not start", { description: problem instanceof Error ? problem.message : undefined });
      // The order can be paid or cancelled in the meantime.
      void load();
    }
  };

  return (
    <main className="min-h-[70vh] bg-white">
      <div className="max-w-2xl mx-auto px-4 md:px-6 py-8 md:py-12">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Finish your payment</h1>
        {!order && !error && <p role="status" className="text-gray-600">Loading your order...</p>}
        {error && (
          <Problem title="We could not open this order">
            <p>{error}</p>
            <div className="mt-3 flex gap-4 font-semibold">
              <button type="button" onClick={() => void load()} className="underline">Try again</button>
              <Link href="/cart" className="underline">Back to cart</Link>
            </div>
          </Problem>
        )}
        {order && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void pay();
            }}
          >
            <StepCard icon={CreditCard} title={`Order ${order.order_code || order.order_number || order.id}`}>
              <ul className="divide-y divide-gray-200 text-sm mb-4">
                {order.items?.map((item) => (
                  <li key={item.id} className="py-2 flex justify-between gap-4">
                    <span>{item.quantity} × {item.product_name}{item.variant_name && ` (${item.variant_name})`}</span>
                    <span className="font-semibold">{formatCurrency(Number(item.total_price))}</span>
                  </li>
                ))}
              </ul>
              <p className="mb-6 flex justify-between text-lg font-semibold text-gray-900 border-t border-gray-300 pt-3">
                <span>Total (delivery and tax included)</span>
                <span data-testid="total">{formatCurrency(Number(order.total_amount))}</span>
              </p>
              <PaymentNotes isOnline />
              <StepButtons back="Back to Cart" onBack={() => router.push("/cart")} next={isBusy ? "Opening payment page..." : "Pay now"} disabled={isBusy} />
            </StepCard>
          </form>
        )}
      </div>
    </main>
  );
}
