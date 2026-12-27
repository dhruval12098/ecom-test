"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import ProductImage from "@/components/common/ProductImage";
import { useCart } from "@/contexts/CartContext";
import { lineUrl } from "@/lib/cart";
import { formatCurrency } from "@/lib/currency";
import type { ShownLine } from "@/lib/quote";

const keyOf = ({ line }: ShownLine) => `${line.isSpecial ? "meal" : "product"}-${line.id}-${line.variantId ?? "base"}`;

const PageLink = ({ item, className, children }: { item: ShownLine; className: string; children: ReactNode }) => {
  const url = lineUrl(item.line);
  return url ? <Link href={url} className={`${className} hover:underline`}>{children}</Link> : <span className={className}>{children}</span>;
};

/** Picture, name, choice and what is wrong with it. */
const Description = ({ item, children }: { item: ShownLine; children?: ReactNode }) => (
  <div className="flex items-start gap-3 min-w-0">
    <div className="w-10 h-10 md:w-11 md:h-11 rounded-lg overflow-hidden border border-black bg-gray-50 shrink-0 relative">
      <ProductImage src={item.imageUrl} alt="" sizes="44px" />
      {item.line.isSpecial && (
        <span className="absolute top-0 left-0 bg-black/85 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-br-md">Meals</span>
      )}
    </div>
    <div className="min-w-0 flex-1">
      <PageLink item={item} className="line-clamp-2 font-semibold text-gray-900 text-[12px] md:text-sm leading-5 md:leading-6">
        {item.name}
      </PageLink>
      {item.choice && <div className="text-[11px] text-gray-600 mt-0.5 truncate">{item.choice}</div>}
      {!item.available && (
        <div className="mt-1 inline-block bg-red-50 border border-red-200 text-red-700 px-2 py-0.5 rounded-md text-[11px] font-semibold">
          Out of Stock
        </div>
      )}
      {item.available && item.problem && <div className="mt-1 text-[11px] font-semibold text-red-700">{item.problem}</div>}
      {children}
    </div>
  </div>
);

const Quantity = ({ item }: { item: ShownLine }) => {
  const { updateQuantity } = useCart();
  const { line, most, available, name } = item;
  const button = "px-2.5 py-1.5 text-gray-600 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors";
  return (
    <div className="inline-flex items-center border border-black rounded-lg overflow-hidden shrink-0">
      <button
        type="button"
        onClick={() => updateQuantity(line, line.quantity - 1, most)}
        disabled={!available || line.quantity <= 1}
        className={button}
        aria-label={`Decrease quantity of ${name}`}
      >
        <Minus className="w-3.5 h-3.5" aria-hidden />
      </button>
      <span className="px-2.5 py-1 text-gray-900 text-sm font-semibold min-w-[40px] text-center border-x border-black">{line.quantity}</span>
      <button
        type="button"
        onClick={() => updateQuantity(line, line.quantity + 1, most)}
        disabled={!available}
        className={button}
        aria-label={`Increase quantity of ${name}`}
      >
        <Plus className="w-3.5 h-3.5" aria-hidden />
      </button>
    </div>
  );
};

const Remove = ({ item }: { item: ShownLine }) => {
  const { removeFromCart } = useCart();
  return (
    <button
      type="button"
      onClick={() => removeFromCart(item.line)}
      className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors border border-transparent hover:border-red-200"
      aria-label={`Remove ${item.name}`}
    >
      <Trash2 className="w-4 h-4 md:w-5 md:h-5" aria-hidden />
    </button>
  );
};

const LineTotal = ({ item }: { item: ShownLine }) => {
  const { quantity } = item.line;
  return (
    <>
      {item.oldPrice && <s className="block text-gray-500 text-xs">{formatCurrency(item.oldPrice * quantity)}</s>}
      <span className="block text-sm md:text-base font-bold text-gray-900">{formatCurrency(item.price * quantity)}</span>
      {item.oldPrice && (
        <span className="block text-[#266000] text-xs font-semibold mt-0.5">
          Save {formatCurrency((item.oldPrice - item.price) * quantity)}
        </span>
      )}
    </>
  );
};

export default function CartLines({ items }: { items: ShownLine[] }) {
  const head = "px-3 md:px-4 py-2.5 font-semibold whitespace-nowrap";
  const cell = "px-3 md:px-4 py-2 align-top";
  return (
    <div className="bg-white border border-black rounded-2xl overflow-hidden">
      <ul className="sm:hidden divide-y divide-gray-200">
        {items.map((item) => (
          <li key={keyOf(item)} className="p-3">
            <div className="flex items-start justify-between gap-3">
              <Description item={item} />
              <Remove item={item} />
            </div>
            <div className="mt-2 flex items-center justify-between">
              <Quantity item={item} />
              <div className="text-right"><LineTotal item={item} /></div>
            </div>
          </li>
        ))}
      </ul>

      <table className="hidden sm:table w-full table-fixed text-sm">
        <thead className="bg-gray-50 text-gray-700">
          <tr>
            <th scope="col" className={`${head} text-left`}>Item</th>
            <th scope="col" className={`${head} text-center w-32`}>Qty</th>
            <th scope="col" className={`${head} text-right hidden md:table-cell w-24`}>Unit</th>
            <th scope="col" className={`${head} text-right hidden md:table-cell w-20`}>VAT</th>
            <th scope="col" className={`${head} text-right w-28`}>Total</th>
            <th scope="col" className="px-2 md:px-3 py-2.5 w-12"><span className="sr-only">Remove</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {items.map((item) => (
            <tr key={keyOf(item)}>
              <td className={cell}>
                <Description item={item}>
                  <div className="md:hidden text-[11px] text-gray-600 mt-2">
                    Unit: <span className="font-semibold text-gray-900">{formatCurrency(item.price)}</span>
                  </div>
                </Description>
              </td>
              <td className={`${cell} text-center`}><Quantity item={item} /></td>
              <td className={`${cell} text-right hidden md:table-cell font-semibold text-gray-900`}>{formatCurrency(item.price)}</td>
              <td className={`${cell} text-right hidden md:table-cell whitespace-nowrap text-gray-700`}>
                {item.taxRate === null ? "-" : `${item.taxRate.toFixed(2)}%`}
              </td>
              <td className={`${cell} text-right whitespace-nowrap`}><LineTotal item={item} /></td>
              <td className="px-2 md:px-3 py-2 text-right align-top"><Remove item={item} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
