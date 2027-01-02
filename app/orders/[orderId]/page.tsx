"use client";

import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IncludedVat } from "@/components/cart/PriceLines";
import ProductImage from "@/components/common/ProductImage";
import StatusPill from "@/components/orders/StatusPill";
import { useReorder } from "@/components/orders/useReorder";
import { card, mainButton, plainButton } from "@/components/ui/styles";
import { useAuth } from "@/contexts/AuthContext";
import ApiService from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import { formatCurrency } from "@/lib/currency";
import { orderDate, orderNumber, orderOutcome, orderSteps, paymentLabel, statusLabel, vatOfItems } from "@/lib/orders";

type Item = { id: number; product_id: number; product_name: string; variant_name?: string | null; image_url?: string | null; quantity: number; unit_price: number; total_price: number; tax_percent?: number | null; vat_amount?: number | null };
type Entry = { id: number; status: string; changed_at?: string };
const money = (value: unknown) => formatCurrency(Number(value) || 0);
const heading = "mb-3 font-bold text-gray-900";

/** The way of the order, one mark per step. Upright on a phone, next to each other on a computer. */
const Steps = ({ steps }: { steps: NonNullable<ReturnType<typeof orderSteps>> }) => (
  <ol aria-label="Progress of your order" className={`${card} flex flex-col gap-4 p-5 sm:flex-row sm:gap-0 sm:p-6`}>
    {steps.map(({ label, isReached, isNow }, index) => (
      <li key={label} aria-current={isNow ? "step" : undefined} className="relative flex items-center gap-3 sm:flex-1 sm:flex-col sm:gap-2 sm:text-center">
        {index > 0 && <span aria-hidden className={`absolute right-1/2 top-3.5 hidden h-0.5 w-full sm:block ${isReached ? "bg-[#266000]" : "bg-gray-200"}`} />}
        <span aria-hidden className={`relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full text-white ${isReached ? "bg-[#266000]" : "border-2 border-gray-200 bg-white"} ${isNow ? "ring-4 ring-[#266000]/15" : ""}`}>
          {isReached && <Check className="h-4 w-4" />}
        </span>
        <span className={`text-sm ${isNow ? "font-bold text-gray-900" : "text-gray-600"}`}>{label}</span>
      </li>
    ))}
  </ol>
);

const Cost = ({ label, children }: { label: string; children: string }) => (
  <div className="flex justify-between gap-3"><dt>{label}</dt><dd className="font-semibold tabular-nums text-gray-900">{children}</dd></div>
);

export default function OrderPage() {
  const orderId = String(useParams()?.orderId || "");
  const router = useRouter();
  const { user, loading } = useAuth();
  const { reorder, reordering } = useReorder();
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

  const items: Item[] = order?.items ?? [];
  const history: Entry[] = order?.status_history ?? [];
  const isPickup = items.length > 0 && order.items.every((item: { product_type?: string }) => item.product_type === "special");
  const steps = order && orderSteps(order, isPickup);
  return (
    <main className="min-h-screen bg-gray-50 py-6 md:py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <Link href={user ? "/account?tab=orders" : "/guest-orders"} className="mb-5 inline-flex items-center text-sm font-semibold text-gray-600 hover:text-gray-900">
          <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
          {user ? "Back to Orders" : "Back to Guest Orders"}
        </Link>
        {!order && !error && <div role="status" className="skeleton h-80"><span className="sr-only">Loading order...</span></div>}
        {error && <p role="alert" className={`${card} p-6 text-sm text-red-700`}>{error}</p>}
        {order && (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="break-all text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">Order #{orderNumber({ id: Number(orderId), ...order })}</h1>
                  <StatusPill status={order.status} />
                </div>
                <p className="mt-1 text-sm text-gray-600">Placed on {orderDate(order.created_at, true)}</p>
              </div>
              {items.length > 0 && (
                <button type="button" onClick={() => void reorder(order.id, items)} disabled={reordering !== null} className={plainButton}>
                  {reordering ? "Adding..." : "Order again"}
                </button>
              )}
            </div>
            {orderOutcome(order) === "unpaid" && (
              <p className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
                This order is not paid yet.
                <Link href={`/checkout?orderId=${order.id}`} className={mainButton}>Finish payment</Link>
              </p>
            )}
            {steps && <Steps steps={steps} />}
            <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="min-w-0 space-y-6">
                <section>
                  <h2 className={heading}>Order Items</h2>
                  <ul className={`${card} divide-y divide-gray-100`}>
                    {items.map((item) => (
                      <li key={item.id} className="flex items-center gap-4 p-4">
                        <span className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-gray-100"><ProductImage src={item.image_url} alt="" sizes="64px" /></span>
                        <div className="min-w-0 flex-1">
                          <div className="break-words font-semibold text-gray-900">{item.product_name}</div>
                          {item.variant_name && <div className="text-sm text-gray-600">{item.variant_name}</div>}
                          <div className="text-sm text-gray-600">Qty: {item.quantity}</div>
                        </div>
                        <div className="font-semibold tabular-nums text-gray-900">{money(item.total_price)}</div>
                      </li>
                    ))}
                    {!items.length && <li className="p-4 text-sm text-gray-600">No items found for this order.</li>}
                  </ul>
                </section>
                <section>
                  <h2 className={heading}>Order Timeline</h2>
                  <ol className={`${card} space-y-4 p-5 text-sm`}>
                    {history.map((entry) => (
                      <li key={entry.id} className="flex justify-between gap-4">
                        <span className="font-semibold text-gray-900">{statusLabel(entry.status)}</span>
                        <span className="text-right text-gray-600">{orderDate(entry.changed_at, true)}</span>
                      </li>
                    ))}
                    {!history.length && <li className="text-gray-600">No timeline available.</li>}
                  </ol>
                </section>
              </div>
              <div className="space-y-6">
                <section>
                  <h2 className={heading}>Summary</h2>
                  <dl className={`${card} space-y-2.5 p-5 text-sm text-gray-600`}>
                    <Cost label="Subtotal">{money(order.subtotal)}</Cost>
                    {!isPickup && <Cost label="Shipping">{Number(order.shipping_fee) ? money(order.shipping_fee) : "Free"}</Cost>}
                    {Number(order.discount_amount) > 0 && <Cost label={order.coupon_code ? `Coupon ${order.coupon_code}` : "Discount"}>{`-${money(order.discount_amount)}`}</Cost>}
                    {!order.prices_include_vat && <Cost label="Tax (VAT)">{money(order.tax_amount)}</Cost>}
                    <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-bold text-gray-900">
                      <dt>Total</dt>
                      <dd className="tabular-nums">{money(order.total_amount)}</dd>
                    </div>
                    {order.prices_include_vat && <IncludedVat taxes={vatOfItems(items)} />}
                  </dl>
                </section>
                <section>
                  <h2 className={heading}>{isPickup ? "Pickup Location" : "Delivery Address"}</h2>
                  <p className={`${card} whitespace-pre-line break-words p-5 text-sm leading-6 text-gray-600`}>
                    {[
                      [order.address_street, order.address_house].filter(Boolean).join(" "),
                      order.address_apartment,
                      [order.address_postal_code, order.address_city].filter(Boolean).join(" "),
                      order.address_country,
                      order.delivery_notes && `Instructions: ${order.delivery_notes}`
                    ].filter(Boolean).join("\n")}
                  </p>
                </section>
                <section>
                  <h2 className={heading}>Payment</h2>
                  <p className={`${card} p-5 text-sm leading-6 text-gray-600`}>
                    Method: {paymentLabel(order.payments?.[0]?.method || order.payment_method)}
                    <br />
                    Status: {statusLabel(order.payments?.[0]?.status)}
                  </p>
                </section>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
