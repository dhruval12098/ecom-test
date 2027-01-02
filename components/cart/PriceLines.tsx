"use client";

import type { ReactNode } from "react";
import { formatCurrency } from "@/lib/currency";
import type { Quote } from "@/lib/quote";

const Row = ({ label, children, isGreen = false }: { label: string; children: ReactNode; isGreen?: boolean }) => (
  <div className={`flex justify-between gap-3 text-sm ${isGreen ? "text-[#266000]" : "text-gray-600"}`}>
    <dt>{label}</dt>
    <dd className={`font-semibold ${isGreen ? "" : "text-gray-900"}`}>{children}</dd>
  </div>
);

/** Subtotal, shipping and coupon, exactly as the server will charge them. VAT is inside the prices, see TotalLine. */
export default function PriceLines({ quote, subtotalLabel = "Subtotal" }: { quote: Quote; subtotalLabel?: string }) {
  const { totals, delivery } = quote;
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
      </dl>
      {totals.discount_amount > 0 && quote.coupon_note && <p className="mt-2 text-xs text-gray-600" data-testid="coupon-note">{quote.coupon_note}</p>}
    </>
  );
}

/** The VAT that is already in the total. With more than one rate, a line for each. */
export const IncludedVat = ({ taxes }: { taxes: Quote["taxes"] }) => (
  <div className="mt-1 space-y-0.5 text-xs text-gray-600" data-testid="included-vat">
    {taxes.map(({ rate, amount }) => <p key={rate}>Including {formatCurrency(amount)} VAT ({rate}%)</p>)}
  </div>
);

export const TotalLine = ({ quote }: { quote: Quote }) => (
  <div className="border-t border-gray-200 pt-4">
    <div className="flex justify-between text-lg font-bold text-gray-900">
      <span>Total</span>
      <span data-testid="total">{formatCurrency(quote.totals.total_amount)}</span>
    </div>
    <IncludedVat taxes={quote.taxes} />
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
