"use client";

import { CreditCard, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { formatCurrency } from "@/lib/currency";
import { StepButtons, StepCard } from "./parts";

const METHODS = [
  { value: "worldline", title: "Pay Online (Worldline)", text: "Secure hosted checkout (Bancontact, Visa, Mastercard).", badge: "WORLDLINE" },
  { value: "cod", title: "Cash on Delivery", text: "Pay when you receive your order", badge: "COD" }
];

export const PaymentNotes = ({ isOnline }: { isOnline: boolean }) => (
  <div className="space-y-4 mb-6 text-xs text-gray-600">
    {isOnline && (
      <p className="bg-gray-50 rounded-xl p-4">
        <strong className="block text-gray-900 text-sm mb-1">Redirecting to Worldline</strong>
        You’ll be redirected to Worldline to complete payment securely. We never store your card details.
      </p>
    )}
    <p className="bg-gray-50 rounded-xl p-4 flex items-start gap-3">
      <ShieldCheck className="h-5 w-5 text-[#266000] shrink-0 mt-0.5" aria-hidden />
      <span>
        <strong className="block text-gray-900 text-sm mb-1">Secure Payment</strong>
        Your payment information is encrypted and processed securely.
      </span>
    </p>
  </div>
);

export default function PaymentStep({ method, onMethod, total, back, onBack, isBusy, children }: {
  method: string;
  onMethod: (method: string) => void;
  /** Only where no summary stands next to this step. */
  total?: number;
  back: string;
  onBack: () => void;
  isBusy: boolean;
  children?: ReactNode;
}) {
  return (
    <StepCard icon={CreditCard} title="Payment Method">
      <fieldset className="space-y-4 mb-6">
        <legend className="sr-only">Choose how to pay</legend>
        {METHODS.map(({ value, title, text, badge }) => (
          <label key={value} className="flex items-start gap-4 p-4 border border-gray-200 rounded-xl cursor-pointer hover:border-gray-400 transition-colors has-[:checked]:border-[#266000] has-[:checked]:bg-[#266000]/5">
            <input
              type="radio"
              name="paymentMethod"
              value={value}
              checked={method === value}
              onChange={() => onMethod(value)}
              className="mt-1 h-5 w-5 shrink-0 accent-[#266000]"
            />
            <span className="grow">
              <span className="block font-bold text-gray-900 mb-1">{title}</span>
              <span className="block text-sm text-gray-600">{text}</span>
            </span>
            <span aria-hidden className="px-2 h-7 bg-gray-100 border border-gray-200 rounded flex items-center text-[10px] font-bold">{badge}</span>
          </label>
        ))}
      </fieldset>
      <PaymentNotes isOnline={method === "worldline"} />
      {total !== undefined && (
        <p className="mb-6 flex justify-between text-lg font-bold text-gray-900">
          <span>Total</span>
          <span data-testid="total">{formatCurrency(total)}</span>
        </p>
      )}
      <StepButtons back={back} onBack={onBack} next={isBusy ? "Placing order..." : "Place Order"} disabled={isBusy} />
      {children}
    </StepCard>
  );
}
