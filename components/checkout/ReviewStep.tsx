"use client";

import { AlertCircle, CheckCircle, ChevronDown, Clock, CreditCard, FileText, Lock, MapPin, Package, Truck } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import PriceLines, { TotalLine } from "@/components/cart/PriceLines";
import ProductImage from "@/components/common/ProductImage";
import { card, plainButton, textLink } from "@/components/ui/styles";
import { addressLine, type CheckoutForm, scheduleLines, type ShopSettings } from "@/lib/checkout";
import { formatCurrency } from "@/lib/currency";
import { paymentLabel } from "@/lib/orders";
import type { Quote, ShownLine } from "@/lib/quote";
import { pickupPlace, Problem, Schedule, StepButtons, StepCard } from "./parts";

export interface CouponProps {
  applied: string | null;
  error: string;
  isBusy: boolean;
  onApply: (code: string) => void;
  onRemove: () => void;
}

function CouponField({ applied, error, isBusy, onApply, onRemove }: CouponProps) {
  const id = useId();
  const [code, setCode] = useState(applied ?? "");
  const button = `${plainButton} px-4`;
  return (
    <div>
      <div className="flex items-center gap-2">
        <input
          id={id}
          aria-label="Coupon code"
          aria-describedby={`${id}-answer`}
          value={code}
          disabled={Boolean(applied)}
          maxLength={40}
          onChange={(event) => setCode(event.target.value)}
          // Enter applies the coupon instead of going to the next step.
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            onApply(code);
          }}
          placeholder="Coupon code"
          className="min-w-0 flex-1 rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#266000] disabled:bg-gray-100"
        />
        {applied ? (
          <button
            type="button"
            onClick={() => {
              setCode("");
              onRemove();
            }}
            className={button}
          >
            Remove
          </button>
        ) : (
          <button type="button" onClick={() => onApply(code)} disabled={isBusy} className={button}>
            {isBusy ? "Applying..." : "Apply"}
          </button>
        )}
      </div>
      <p id={`${id}-answer`} role="status" className={`text-xs ${error ? "mt-2 text-red-700" : applied ? "mt-2 text-green-800" : ""}`}>
        {error || (applied && `Applied: ${applied}`)}
      </p>
    </div>
  );
}

const Block = ({ icon: Icon, title, onEdit, editLabel, children }: { icon: typeof MapPin; title: string; onEdit: () => void; editLabel: string; children: ReactNode }) => (
  <section className="mb-6 rounded-xl border border-gray-200 p-4">
    <div className="flex items-center justify-between mb-3">
      <h3 className="font-bold text-gray-900 flex items-center gap-2">
        <Icon className="h-4 w-4 text-[#266000]" aria-hidden />
        {title}
      </h3>
      <button type="button" onClick={onEdit} aria-label={editLabel} className={`${textLink} text-sm`}>Edit</button>
    </div>
    {children}
  </section>
);

export function ReviewStep({ items, form, settings, isPickup, paymentMethod, isMobile, blocker, isBusy, onEditAddress, onEditPayment, onBack }: {
  items: ShownLine[];
  form: CheckoutForm;
  settings: ShopSettings;
  isPickup: boolean;
  paymentMethod: string;
  isMobile: boolean;
  blocker: string | null;
  isBusy: boolean;
  onEditAddress: () => void;
  onEditPayment: () => void;
  onBack: () => void;
}) {
  const shown = items.filter((item) => item.available);
  const leftOut = items.filter((item) => !item.available);
  const cell = "px-3 py-3 align-top";
  return (
    <StepCard icon={CheckCircle} title="Review Your Order">
      <section className="mb-6">
        <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Package className="h-4 w-4 text-[#266000]" aria-hidden />
          Order Items ({shown.length})
        </h3>
        <table className="w-full text-sm rounded-xl overflow-hidden">
          <thead className="bg-gray-50 text-gray-700">
            <tr>
              <th scope="col" className={`${cell} text-left font-semibold`}>Item</th>
              <th scope="col" className={`${cell} text-center font-semibold w-16`}>Qty</th>
              <th scope="col" className={`${cell} text-right font-semibold hidden md:table-cell w-24`}>Unit</th>
              <th scope="col" className={`${cell} text-right font-semibold w-28`}>Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {shown.map((item) => (
              <tr key={`${item.line.isSpecial}:${item.line.id}:${item.line.variantId ?? ""}`}>
                <td className={cell}>
                  <div className="flex items-start gap-3">
                    <div className="hidden sm:block w-12 h-12 rounded-lg overflow-hidden border border-gray-200 shrink-0">
                      <ProductImage src={item.imageUrl} alt="" sizes="64px" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-gray-900 break-words">{item.name}</div>
                      {item.choice && <div className="text-xs text-gray-600 mt-0.5">{item.choice}</div>}
                    </div>
                  </div>
                </td>
                <td className={`${cell} text-center font-semibold text-gray-900`}>{item.line.quantity}</td>
                <td className={`${cell} text-right text-gray-900 hidden md:table-cell`}>{formatCurrency(item.price)}</td>
                <td className={`${cell} text-right font-semibold text-gray-900 whitespace-nowrap`}>
                  {item.oldPrice && <s className="block text-gray-500 text-xs font-normal">{formatCurrency(item.oldPrice * item.line.quantity)}</s>}
                  {formatCurrency(item.price * item.line.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {leftOut.length > 0 && (
          <p className="mt-3 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            Not available and left out of this order: {leftOut.map((item) => item.name).join(", ")}
          </p>
        )}
      </section>

      <Block
        icon={MapPin}
        title={isPickup ? "Pickup Location" : "Delivery Address"}
        editLabel={isPickup ? "Edit pickup details" : "Edit delivery address"}
        onEdit={onEditAddress}
      >
        <div className="text-gray-700 text-sm leading-relaxed break-words">
          <p className="font-semibold text-gray-900">
            {[`${form.firstName} ${form.lastName}`.trim(), form.hasBusiness && form.company].filter(Boolean).join(", ")}
          </p>
          <p>{isPickup ? pickupPlace(settings) : addressLine(form)}</p>
          <p className="mt-2">{form.email} • {form.phone}</p>
          {form.hasBusiness && form.vatNumber && <p>VAT: {form.vatNumber}</p>}
          {form.deliveryNotes.trim() && <p className="mt-2 whitespace-pre-wrap">Instructions: {form.deliveryNotes}</p>}
        </div>
      </Block>
      {!isPickup && <Schedule lines={scheduleLines(settings)} />}
      <Block icon={CreditCard} title="Payment Method" editLabel="Edit payment method" onEdit={onEditPayment}>
        <p className="text-gray-700 font-semibold text-sm">{paymentLabel(paymentMethod)}</p>
      </Block>

      <div className="mb-6 bg-yellow-50 border border-yellow-300 rounded-xl p-4 flex gap-3 text-sm text-yellow-900">
        <AlertCircle className="h-5 w-5 text-yellow-700 shrink-0 mt-0.5" aria-hidden />
        <div>
          <p className="font-semibold mb-1">Please review your order carefully</p>
          <p>Once placed, some details cannot be changed. Make sure your {isPickup ? "pickup details" : "delivery address"} and contact information are correct.</p>
        </div>
      </div>

      <StepButtons back={isPickup ? "Back to Pickup" : "Back to Delivery"} onBack={onBack} next={isMobile ? "Continue to Summary" : "Continue to Payment"} disabled={isBusy} />
      {blocker && <Problem title="This order cannot be placed yet">{blocker}</Problem>}
    </StepCard>
  );
}

const Charges = ({ quote, coupon }: { quote: Quote; coupon: CouponProps }) => (
  <div className="space-y-3">
    <CouponField {...coupon} />
    <PriceLines quote={quote} />
    <TotalLine quote={quote} />
  </div>
);

/** The extra step on a phone, where there is no room for the summary next to the order. */
export const SummaryStep = ({ quote, coupon, count, isBusy, onBack }: { quote: Quote; coupon: CouponProps; count: number; isBusy: boolean; onBack: () => void }) => (
  <StepCard icon={FileText} title="Order Summary">
    <div className="mb-6">
      <div className="mb-4 flex items-center justify-between text-sm text-gray-700">
        <span>Items: <strong className="text-gray-900">{count}</strong></span>
        <button type="button" onClick={onBack} className={textLink}>Edit Order</button>
      </div>
      <Charges quote={quote} coupon={coupon} />
    </div>
    <StepButtons back="Back to Review" onBack={onBack} next="Continue to Payment" disabled={isBusy} />
  </StepCard>
);

const ItemList = ({ items }: { items: ShownLine[] }) => (
  <ul className="max-h-80 space-y-3 overflow-y-auto">
    {items.map((item) => (
      <li key={`${item.line.isSpecial}:${item.line.id}:${item.line.variantId ?? ""}`} className="flex items-center gap-3 text-sm">
        <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-white">
          <ProductImage src={item.imageUrl} alt="" sizes="64px" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 break-words font-medium text-gray-900">{item.name}</span>
          <span className="block text-xs text-gray-600">{[item.choice, `Qty ${item.line.quantity}`].filter(Boolean).join(" · ")}</span>
        </span>
        <span className="font-semibold text-gray-900">{formatCurrency(item.price * item.line.quantity)}</span>
      </li>
    ))}
  </ul>
);

const PROMISES = [
  { icon: Lock, text: "Secure SSL encrypted checkout" },
  { icon: Truck, text: "Free delivery available from €25 depending on location" },
  { icon: Clock, text: "Same-day delivery (order before 10 AM, selected areas)" },
  { icon: MapPin, text: "Delivery across Belgium" },
  { icon: CheckCircle, text: "Quality & freshness guaranteed" }
];

/** Next to every step on a computer. */
export function SummarySide({ quote, items, coupon, showItems, isCurrent, waiting }: {
  quote: Quote | null;
  items: ShownLine[];
  coupon: CouponProps;
  /** The review step has its own list. */
  showItems: boolean;
  /** False while a new total is on its way. */
  isCurrent: boolean;
  waiting: ReactNode;
}) {
  const shown = items.filter((item) => item.available);
  const pieces = shown.reduce((sum, item) => sum + item.line.quantity, 0);
  return (
    <aside aria-label="Order summary">
      <div className={`${card} sticky top-24 space-y-5 p-5`}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Order Summary</h2>
          <span className="text-sm text-gray-600">{pieces} {pieces === 1 ? "item" : "items"}</span>
        </div>
        {showItems && <ItemList items={shown} />}
        {quote ? (
          <div aria-busy={!isCurrent} className={`border-t border-gray-200 pt-5 transition-opacity ${isCurrent ? "" : "opacity-60"}`}>
            <Charges quote={quote} coupon={coupon} />
            {!quote.is_pickup && !quote.delivery && <p className="mt-2 text-xs text-gray-600">Shipping is added once your address is filled in.</p>}
          </div>
        ) : waiting}
        <ul className="space-y-2.5 border-t border-gray-200 pt-5 text-xs text-gray-600">
          {PROMISES.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-2">
              <Icon className="h-4 w-4 shrink-0 text-[#266000]" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

/** On a phone: one line above the step that opens to show the order. */
export const SummaryLine = ({ quote, items }: { quote: Quote; items: ShownLine[] }) => (
  <details className={`${card} group px-4 py-3`}>
    <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-gray-900">
      Show your order
      <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden />
      <span className="ml-auto text-base font-bold">{formatCurrency(quote.totals.total_amount)}</span>
    </summary>
    <div className="mt-4 space-y-4 border-t border-gray-200 pt-4">
      <ItemList items={items.filter((item) => item.available)} />
      <PriceLines quote={quote} />
      {!quote.is_pickup && !quote.delivery && <p className="text-xs text-gray-600">Shipping is added once your address is filled in.</p>}
    </div>
  </details>
);
