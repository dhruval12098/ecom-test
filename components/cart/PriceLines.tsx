"use client";

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { formatCurrency } from "@/lib/currency";
import { type Quote, taxLabel } from "@/lib/quote";

const Row = ({ label, children, isGreen = false }: { label: string; children: ReactNode; isGreen?: boolean }) => (
  <div className={`flex justify-between gap-3 text-sm ${isGreen ? "text-[#266000]" : "text-gray-600"}`}>
    <dt>{label}</dt>
    <dd className={`font-semibold ${isGreen ? "" : "text-gray-900"}`}>{children}</dd>
  </div>
);

/** Subtotal, shipping, coupon and tax, exactly as the server will charge them. */
export default function PriceLines({ quote, subtotalLabel = "Subtotal" }: { quote: Quote; subtotalLabel?: string }) {
  const { totals, taxes, delivery } = quote;
  const isShippingKnown = quote.is_pickup || Boolean(delivery?.allowed);
  return (
    <>
      <dl className="space-y-2">
        <Row label={subtotalLabel}>{formatCurrency(totals.subtotal)}</Row>
        <Row label="Shipping">
          {!isShippingKnown ? "-" : totals.shipping_fee ? formatCurrency(totals.shipping_fee) : <span className="text-[#266000]">FREE</span>}
        </Row>
        {totals.discount_amount > 0 && (
          <Row label={quote.coupon ? `Coupon ${quote.coupon.code}` : "Coupon"} isGreen>
            -{formatCurrency(totals.discount_amount)}
          </Row>
        )}
        <Row label={taxLabel(quote)}>{formatCurrency(totals.tax_amount)}</Row>
      </dl>
      {taxes.length > 1 && (
        <details className="group rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700">
          <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-gray-800">
            VAT summary
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <dl className="mt-2 space-y-1">
            {taxes.map(({ rate, amount }) => (
              <div key={rate} className="flex justify-between">
                <dt>VAT {rate.toFixed(2)}%</dt>
                <dd className="font-semibold text-gray-900">{formatCurrency(amount)}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </>
  );
}

export const TotalLine = ({ quote }: { quote: Quote }) => (
  <div className="flex justify-between border-t border-gray-200 pt-4 text-lg font-bold text-gray-900">
    <span>Total</span>
    <span data-testid="total">{formatCurrency(quote.totals.total_amount)}</span>
  </div>
);

/** How much more to buy for free delivery. */
export function FreeDeliveryBar({ quote }: { quote: Quote }) {
  const { free_from: from, missing_for_free: missing } = quote.delivery ?? {};
  if (!from || !missing) return null;
  return (
    <div className="rounded-xl bg-[#266000]/5 p-3.5">
      <p className="mb-2 text-sm text-gray-700">Add <strong className="text-gray-900">{formatCurrency(missing)}</strong> more for free shipping</p>
      <div className="h-1.5 w-full rounded-full bg-gray-200" aria-hidden>
        <div className="bg-[#266000] h-full rounded-full transition-all" style={{ width: `${Math.max(0, 100 - (missing / from) * 100)}%` }} />
      </div>
    </div>
  );
}
