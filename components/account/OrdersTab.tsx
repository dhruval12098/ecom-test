"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useCart } from "@/contexts/CartContext";
import ApiService from "@/lib/api";
import { fromOrderItem } from "@/lib/cart";
import { formatCurrency } from "@/lib/currency";
import { orderOutcome, STATUS_STYLES, statusLabel } from "@/lib/orders";

type Order = {
  id: number;
  order_code?: string | null;
  order_number?: string | null;
  created_at?: string | null;
  status?: string | null;
  payment_status?: string | null;
  payment_method?: string | null;
  total_amount?: number | string | null;
  items_count?: number | null;
};
const PAGE_SIZE = 10;
const button = "px-4 py-2 rounded-lg border border-black bg-white font-semibold text-gray-900 disabled:opacity-50";

const Status = ({ order }: { order: Order }) => {
  const status = statusLabel(order.status);
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold border ${STATUS_STYLES[status] ?? "bg-gray-50 text-gray-700 border-gray-200"}`}>{status}</span>
  );
};

export default function OrdersTab({ customerId }: { customerId: number }) {
  const router = useRouter();
  const { addMany } = useCart();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [round, setRound] = useState(0);
  const [page, setPage] = useState(1);
  const [reordering, setReordering] = useState<number | null>(null);

  useEffect(() => {
    let isWanted = true;
    ApiService.getOrdersByContact({ customerId }).then(
      (found) => isWanted && setOrders(found),
      () => isWanted && setHasFailed(true)
    );
    return () => {
      isWanted = false;
    };
  }, [customerId, round]);

  const reorder = async (id: number) => {
    setReordering(id);
    try {
      const items = (await ApiService.getOrderById(id))?.items ?? [];
      if (!items.length) return void toast.error("No items found for this order");
      const left = addMany(items.map(fromOrderItem));
      if (left.length) toast.info("Not everything could be added to your cart", { description: left.join(", ") });
      else toast.success("Items added to cart", { description: "Prices and stock are checked again in the cart." });
      router.push("/cart");
    } catch {
      toast.error("Failed to reorder items");
    } finally {
      setReordering(null);
    }
  };

  const pages = Math.max(1, Math.ceil((orders?.length ?? 0) / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const shown = orders?.slice(start, start + PAGE_SIZE) ?? [];
  const cell = "px-3 sm:px-4 py-3";
  const wide = "hidden sm:table-cell";

  return (
    <section className="bg-white border border-black rounded-2xl p-4 sm:p-6 lg:p-8">
      <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6">Order History</h2>
      {hasFailed ? (
        <div role="alert" className="text-sm text-red-700">
          We could not load your orders.{" "}
          <button
            type="button"
            onClick={() => {
              setHasFailed(false);
              setRound(round + 1);
            }}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      ) : !orders ? (
        <div role="status" className="space-y-3">
          <span className="sr-only">Loading orders</span>
          <div className="skeleton h-12" />
          <div className="skeleton h-12" />
        </div>
      ) : !orders.length ? (
        <p className="text-sm text-gray-600">No orders found.</p>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-black overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-700 text-left">
                <tr>
                  <th scope="col" className={cell}>Order</th>
                  <th scope="col" className={`${cell} ${wide}`}>Items</th>
                  <th scope="col" className={`${cell} ${wide}`}>Status</th>
                  <th scope="col" className={`${cell} ${wide} text-right`}>Total</th>
                  <th scope="col" className={`${cell} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {shown.map((order) => {
                  const number = order.order_code || order.order_number || order.id;
                  const count = Number(order.items_count || 0);
                  return (
                    <tr key={order.id} className="hover:bg-gray-50 align-top">
                      <td className={cell}>
                        <div className="font-semibold text-gray-900 break-all">#{number}</div>
                        <div className="text-gray-600">{order.created_at && new Date(order.created_at).toLocaleDateString()}</div>
                        <div className="sm:hidden mt-1 space-y-1">
                          <Status order={order} />
                          <div className="font-bold text-gray-900">{formatCurrency(Number(order.total_amount || 0))}</div>
                        </div>
                      </td>
                      <td className={`${cell} ${wide} text-gray-700`}>{count} {count === 1 ? "item" : "items"}</td>
                      <td className={`${cell} ${wide}`}><Status order={order} /></td>
                      <td className={`${cell} ${wide} text-right font-bold text-gray-900`}>{formatCurrency(Number(order.total_amount || 0))}</td>
                      <td className={cell}>
                        <div className="flex flex-col sm:flex-row items-end sm:items-center justify-end gap-3 font-semibold">
                          {orderOutcome(order) === "unpaid" && (
                            <Link href={`/checkout?orderId=${order.id}`} aria-label={`Retry payment of order ${number}`} className="text-black hover:underline">Retry Payment</Link>
                          )}
                          <Link href={`/orders/${order.id}`} aria-label={`View order ${number}`} className="text-[#266000] hover:underline">View</Link>
                          <button
                            type="button"
                            aria-label={`Reorder order ${number}`}
                            onClick={() => void reorder(order.id)}
                            disabled={reordering !== null}
                            className="bg-white border border-black text-gray-900 px-3 py-1.5 rounded-lg hover:border-[#266000] hover:text-[#266000] disabled:opacity-70"
                          >
                            {reordering === order.id ? "..." : "Reorder"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-gray-600">
            <p>Showing {start + 1}-{start + shown.length} of {orders.length}</p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setPage(page - 1)} disabled={page === 1} className={button}>Prev</button>
              <span className="min-w-[90px] text-center">Page {page} of {pages}</span>
              <button type="button" onClick={() => setPage(page + 1)} disabled={page === pages} className={button}>Next</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
