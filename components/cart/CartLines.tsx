"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import ProductImage from "@/components/common/ProductImage";
import { card } from "@/components/ui/styles";
import { useCart } from "@/contexts/CartContext";
import { lineUrl } from "@/lib/cart";
import { formatCurrency } from "@/lib/currency";
import type { ShownLine } from "@/lib/quote";

const keyOf = ({ line }: ShownLine) => `${line.isSpecial ? "meal" : "product"}-${line.id}-${line.variantId ?? "base"}`;

const Quantity = ({ item }: { item: ShownLine }) => {
  const { updateQuantity } = useCart();
  const { line, most, available, name } = item;
  const button = "grid h-10 w-10 place-items-center rounded-full text-gray-700 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30";
  return (
    <div className="inline-flex items-center rounded-full border border-gray-300 bg-white">
      <button
        type="button"
        onClick={() => updateQuantity(line, line.quantity - 1, most)}
        disabled={!available || line.quantity <= 1}
        className={button}
        aria-label={`Decrease quantity of ${name}`}
      >
        <Minus className="h-4 w-4" aria-hidden />
      </button>
      <span className="min-w-8 text-center text-sm font-semibold tabular-nums text-gray-900">{line.quantity}</span>
      <button
        type="button"
        onClick={() => updateQuantity(line, line.quantity + 1, most)}
        disabled={!available}
        className={button}
        aria-label={`Increase quantity of ${name}`}
      >
        <Plus className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
};

const LineTotal = ({ item }: { item: ShownLine }) => {
  const { quantity } = item.line;
  return (
    <div className="ml-auto text-right tabular-nums">
      {item.oldPrice && <s className="mr-1.5 text-xs text-gray-500">{formatCurrency(item.oldPrice * quantity)}</s>}
      <span className="text-base font-bold text-gray-900">{formatCurrency(item.price * quantity)}</span>
      {item.oldPrice && (
        <span className="block text-xs font-semibold text-[#266000]">Save {formatCurrency((item.oldPrice - item.price) * quantity)}</span>
      )}
    </div>
  );
};

const Line = ({ item }: { item: ShownLine }) => {
  const { removeFromCart } = useCart();
  const url = lineUrl(item.line);
  const nameStyle = "line-clamp-2 font-semibold text-gray-900";
  const details = [item.choice, `${formatCurrency(item.price)} each`, item.taxRate !== null && `VAT ${item.taxRate}%`].filter(Boolean);
  return (
    <li className="flex gap-4 p-4 sm:p-5">
      <div className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gray-100 sm:h-24 sm:w-24 ${item.available ? "" : "opacity-50"}`}>
        <ProductImage src={item.imageUrl} alt="" sizes="96px" />
        {item.line.isSpecial && (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-black/80 px-2 py-0.5 text-[10px] font-semibold text-white">Meals</span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {url ? <Link href={url} className={`${nameStyle} hover:underline`}>{item.name}</Link> : <span className={nameStyle}>{item.name}</span>}
            <p className="mt-0.5 text-xs text-gray-600 sm:text-sm">{details.join(" · ")}</p>
            {!item.available && (
              <span className="mt-2 inline-block rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">Out of Stock</span>
            )}
            {item.available && item.problem && <p className="mt-1.5 text-xs font-semibold text-red-700">{item.problem}</p>}
          </div>
          <button
            type="button"
            onClick={() => removeFromCart(item.line)}
            className="-mr-2 -mt-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-gray-500 transition-colors hover:bg-red-50 hover:text-red-700"
            aria-label={`Remove ${item.name}`}
          >
            <Trash2 className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Quantity item={item} />
          <LineTotal item={item} />
        </div>
      </div>
    </li>
  );
};

export default function CartLines({ items }: { items: ShownLine[] }) {
  return (
    <ul aria-label="Products in your cart" className={`${card} divide-y divide-gray-100`}>
      {items.map((item) => <Line key={keyOf(item)} item={item} />)}
    </ul>
  );
}
