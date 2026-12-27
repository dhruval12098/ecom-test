"use client";

import { ArrowLeft, Package } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import ApiService from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import { formatCurrency } from "@/lib/currency";
import { orderOutcome, paymentLabel, statusLabel } from "@/lib/orders";

const box = "border border-gray-200 rounded-xl p-4";
const time = (value?: string | null) => (value ? new Date(value).toLocaleString() : "");

export default function OrderPage() {
  const orderId = String(useParams()?.orderId || "");
  const router = useRouter();
  const { user, loading } = useAuth();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState("");

  // The backend decides who may see it: the customer, or a guest with the pass from ordering or from the emailed code.
  useEffect(() => {
    if (loading) return;
    let isWanted = true;
    ApiService.getOrderById(orderId).then(
      (found) => isWanted && (found ? setOrder(found) : setError("Order not found")),
      (problem) => {
        if (!isWanted) return;
        const isRefused = problem instanceof ApiError && problem.status < 500;
        if (isRefused && !user) router.replace("/guest-orders");
        else setError(isRefused ? "We could not find this order in your account." : "We could not load this order. Please try again.");
      }
    );
    return () => {
      isWanted = false;
    };
  }, [orderId, user, loading, router]);

  const items = order?.items ?? [];
  const history = order?.status_history ?? [];
  const isPickup = items.length > 0 && items.every((item: { product_type?: string }) => item.product_type === "special");
  return (
    <main className="min-h-screen bg-gray-50 py-10">
      <div className="max-w-4xl mx-auto px-4">
        <Link href={user ? "/account?tab=orders" : "/guest-orders"} className="mb-6 inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
          <ArrowLeft className="h-4 w-4 mr-2" aria-hidden />
          {user ? "Back to Orders" : "Back to Guest Orders"}
        </Link>
        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          {!order && !error && <p role="status" className="text-sm text-gray-600">Loading order...</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {order && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Order #{order.order_code || order.order_number || orderId}</h1>
                  <p className="text-sm text-gray-600">{time(order.created_at)} · {statusLabel(order.status)}</p>
                </div>
                <div className="sm:text-right">
                  <div className="text-sm text-gray-600">Total</div>
                  <div className="text-2xl font-bold text-gray-900">{formatCurrency(Number(order.total_amount) || 0)}</div>
                </div>
              </div>
              {orderOutcome(order) === "unpaid" && (
                <p className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  This order is not paid yet.
                  <Link href={`/checkout?orderId=${order.id}`} className="rounded-lg bg-black px-4 py-2 font-semibold text-white">Finish payment</Link>
                </p>
              )}
              <div className="mt-6 space-y-6">
                <section>
                  <h2 className="text-lg font-semibold text-gray-900 mb-3">Order Items</h2>
                  <ul className="space-y-3">
                    {items.map((item: { id: number; product_name: string; variant_name?: string; quantity: number; total_price: number }) => (
                      <li key={item.id} className={`flex items-center justify-between gap-3 ${box}`}>
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                            <Package className="h-5 w-5 text-gray-500" aria-hidden />
                          </span>
                          <div className="min-w-0">
                            <div className="font-medium text-gray-900 break-words">{item.product_name}</div>
                            {item.variant_name && <div className="text-xs text-gray-600">{item.variant_name}</div>}
                            <div className="text-xs text-gray-600">Qty: {item.quantity}</div>
                          </div>
                        </div>
                        <div className="font-semibold text-gray-900">{formatCurrency(Number(item.total_price) || 0)}</div>
                      </li>
                    ))}
                    {!items.length && <li className="text-sm text-gray-600">No items found for this order.</li>}
                  </ul>
                </section>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <section className={box}>
                    <h2 className="text-sm font-semibold text-gray-900 mb-2">{isPickup ? "Pickup Location" : "Delivery Address"}</h2>
                    <p className="text-sm text-gray-600 whitespace-pre-line break-words">
                      {[
                        [order.address_street, order.address_house].filter(Boolean).join(" "),
                        order.address_apartment,
                        [order.address_postal_code, order.address_city].filter(Boolean).join(" "),
                        order.address_country,
                        order.delivery_notes && `Instructions: ${order.delivery_notes}`
                      ].filter(Boolean).join("\n")}
                    </p>
                  </section>
                  <section className={box}>
                    <h2 className="text-sm font-semibold text-gray-900 mb-2">Payment</h2>
                    <p className="text-sm text-gray-600">
                      Method: {paymentLabel(order.payments?.[0]?.method || order.payment_method)}
                      <br />
                      Status: {statusLabel(order.payments?.[0]?.status)}
                    </p>
                  </section>
                </div>
                <section className={box}>
                  <h2 className="text-sm font-semibold text-gray-900 mb-3">Order Timeline</h2>
                  <ol className="space-y-3 text-sm">
                    {history.map((entry: { id: number; status: string; changed_at?: string }) => (
                      <li key={entry.id}>
                        <div className="font-medium text-gray-900">{statusLabel(entry.status)}</div>
                        <div className="text-xs text-gray-600">{time(entry.changed_at)}</div>
                      </li>
                    ))}
                    {!history.length && <li className="text-gray-600">No timeline available.</li>}
                  </ol>
                </section>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
