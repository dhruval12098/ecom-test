import type { ReactNode } from "react";
import ProductImage from "@/components/common/ProductImage";
import { card } from "@/components/ui/styles";
import { formatCurrency } from "@/lib/currency";
import { orderDate, type OrderInList, orderNumber } from "@/lib/orders";
import StatusPill from "./StatusPill";

const SHOWN = 4;

/** One order in a list: where it stands, what was in it, what it cost and what can be done with it. */
export default function OrderCard({ order, children }: { order: OrderInList; children: ReactNode }) {
  const items = order.items ?? [];
  const count = Number(order.items_count || 0);
  const more = items.length - SHOWN;
  return (
    <li className={`${card} p-4 transition-shadow hover:shadow-md sm:p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-all font-bold text-gray-900">Order #{orderNumber(order)}</h3>
          <p className="mt-0.5 text-sm text-gray-600">{orderDate(order.created_at)}</p>
        </div>
        <StatusPill status={order.status} />
      </div>
      {items.length > 0 && (
        <div className="mt-4 flex items-center gap-3">
          <div className="flex shrink-0 -space-x-3" aria-hidden>
            {items.slice(0, SHOWN).map((item, index) => (
              <span key={index} className="h-12 w-12 overflow-hidden rounded-xl border-2 border-white bg-gray-100 ring-1 ring-gray-200">
                <ProductImage src={item.image_url} alt="" sizes="48px" />
              </span>
            ))}
            {more > 0 && (
              <span className="z-10 grid h-12 w-12 place-items-center rounded-xl border-2 border-white bg-gray-100 text-xs font-bold text-gray-700 ring-1 ring-gray-200">+{more}</span>
            )}
          </div>
          <p className="line-clamp-2 min-w-0 text-sm text-gray-600">{items.map((item) => item.product_name).join(", ")}</p>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
        <p className="text-sm text-gray-600">
          <span className="text-base font-bold text-gray-900">{formatCurrency(Number(order.total_amount || 0))}</span> · {count} {count === 1 ? "item" : "items"}
        </p>
        <div className="flex items-center gap-2 max-sm:w-full max-sm:[&>*]:flex-1 max-sm:[&>*]:whitespace-nowrap max-sm:[&>*]:px-2.5">{children}</div>
      </div>
    </li>
  );
}
