"use client";

import { Package } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import OrderCard from "@/components/orders/OrderCard";
import { useReorder } from "@/components/orders/useReorder";
import EmptyState from "@/components/ui/EmptyState";
import { mainButton, plainButton } from "@/components/ui/styles";
import ApiService from "@/lib/api";
import { type OrderInList, orderNumber, orderOutcome, statusLabel } from "@/lib/orders";
import { useMine } from "./useMine";

const PAGE_SIZE = 10;
const isStopped = (order: OrderInList) => ["Cancelled", "Refunded"].includes(statusLabel(order.status));
const isDelivered = (order: OrderInList) => statusLabel(order.status) === "Delivered";
const FILTERS: [string, (order: OrderInList) => boolean][] = [
  ["All", () => true],
  ["In progress", (order) => !isStopped(order) && !isDelivered(order)],
  ["Delivered", isDelivered],
  ["Cancelled", isStopped]
];

/** What can be done with an order in the list. */
export function OrderActions({ order }: { order: OrderInList }) {
  const { reorder, reordering } = useReorder();
  const number = orderNumber(order);
  return (
    <>
      {orderOutcome(order) === "unpaid" && (
        <Link href={`/checkout?orderId=${order.id}`} aria-label={`Retry payment of order ${number}`} className={mainButton}>Retry Payment</Link>
      )}
      <button type="button" aria-label={`Reorder order ${number}`} onClick={() => void reorder(order.id)} disabled={reordering !== null} className={plainButton}>
        {reordering === order.id ? "Adding..." : "Reorder"}
      </button>
      <Link href={`/orders/${order.id}`} aria-label={`View order ${number}`} className={plainButton}>View</Link>
    </>
  );
}

export default function OrdersTab({ userId }: { userId: string }) {
  const { value: orders, hasFailed, reload } = useMine<OrderInList[]>(useCallback(() => ApiService.getMyOrders(userId), [userId]));
  const [filter, setFilter] = useState(0);
  const [page, setPage] = useState(1);

  const found = orders?.filter(FILTERS[filter][1]) ?? [];
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const shown = found.slice(start, start + PAGE_SIZE);

  return (
    <section>
      <h2 className="mb-4 text-xl font-bold text-gray-900">Order History</h2>
      {hasFailed ? (
        <div role="alert" className="text-sm text-red-700">
          We could not load your orders. <button type="button" onClick={reload} className="font-semibold underline">Try again</button>
        </div>
      ) : !orders ? (
        <div role="status" className="space-y-4">
          <span className="sr-only">Loading orders</span>
          <div className="skeleton h-44" />
          <div className="skeleton h-44" />
        </div>
      ) : !orders.length ? (
        <EmptyState icon={Package} title="No orders found." text="Your orders appear here, so you can follow them and order the same again." action="Start Shopping" />
      ) : (
        <div className="space-y-4">
          <div role="group" aria-label="Show orders" className="scrollbar-hide -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {FILTERS.map(([label, belongs], index) => (
              <button
                key={label}
                type="button"
                aria-pressed={filter === index}
                onClick={() => {
                  setFilter(index);
                  setPage(1);
                }}
                className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                  filter === index ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
                }`}
              >
                {label} ({orders.filter(belongs).length})
              </button>
            ))}
          </div>
          {!shown.length && <p role="status" className="py-8 text-center text-sm text-gray-600">No orders here.</p>}
          <ul className="space-y-4">
            {shown.map((order) => <OrderCard key={order.id} order={order}><OrderActions order={order} /></OrderCard>)}
          </ul>
          {pages > 1 && (
            <nav aria-label="Order pages" className="flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
              <p>Showing {start + 1}-{start + shown.length} of {found.length}</p>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setPage(page - 1)} disabled={page === 1} className={plainButton}>Prev</button>
                <span>Page {page} of {pages}</span>
                <button type="button" onClick={() => setPage(page + 1)} disabled={page === pages} className={plainButton}>Next</button>
              </div>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}
