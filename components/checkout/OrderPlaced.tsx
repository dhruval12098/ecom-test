"use client";

import { CheckCircle, Mail, Package, Truck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { addressLine, type CheckoutForm, type ShopSettings } from "@/lib/checkout";
import { formatCurrency } from "@/lib/currency";
import { paymentLabel } from "@/lib/orders";
import { pickupPlace } from "./parts";

const Info = ({ icon: Icon, title, children }: { icon: typeof Mail; title: string; children: ReactNode }) => (
  <div className="bg-white border border-gray-200 shadow-sm rounded-2xl p-6 text-left">
    <h2 className="font-bold text-gray-900 flex items-center gap-3 mb-3">
      <span className="w-10 h-10 bg-gray-50 border border-gray-200 rounded-full flex items-center justify-center">
        <Icon className="h-5 w-5 text-[#266000]" aria-hidden />
      </span>
      {title}
    </h2>
    <p className="text-sm text-gray-600 break-words">{children}</p>
  </div>
);

export interface PlacedOrder {
  id: number;
  number: string;
  total: number;
  method: string;
  isPickup: boolean;
}

export default function OrderPlaced({ order, form, settings }: { order: PlacedOrder; form: CheckoutForm; settings: ShopSettings }) {
  const { support_email: email, phone } = settings ?? {};
  const link = "text-[#266000] font-semibold underline";
  return (
    <main className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-4 md:px-6 py-12 md:py-20">
        <div className="bg-white border border-gray-200 shadow-sm rounded-3xl p-6 md:p-12 text-center">
          <div className="w-20 h-20 bg-[#266000] rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-12 w-12 text-white" aria-hidden />
          </div>
          <h1 tabIndex={-1} data-step-title className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 focus:outline-none">Order Confirmed!</h1>
          <p className="text-lg md:text-xl text-gray-600 mb-6">Thank you for your order, {form.firstName}!</p>

          <div className="bg-gray-50 border border-gray-200 shadow-sm rounded-2xl p-6 md:p-8 mb-8">
            <p className="flex items-center justify-center gap-3 mb-2 text-sm text-gray-600">
              <Package className="h-6 w-6 text-[#266000]" aria-hidden />
              Order Number
            </p>
            <p data-testid="order-number" className="text-2xl md:text-3xl font-bold text-gray-900 mb-6">{order.number}</p>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left text-sm">
              <div>
                <dt className="text-gray-600 mb-1">Total Amount</dt>
                <dd className="text-xl font-bold text-gray-900">{formatCurrency(order.total)}</dd>
              </div>
              <div>
                <dt className="text-gray-600 mb-1">Payment Method</dt>
                <dd className="text-lg font-semibold text-gray-900">{paymentLabel(order.method)}</dd>
              </div>
              <div className="md:col-span-2">
                <dt className="text-gray-600 mb-1">{order.isPickup ? "Pickup Location" : "Delivery Address"}</dt>
                <dd className="text-gray-900 break-words">{order.isPickup ? pickupPlace(settings) : addressLine(form)}</dd>
              </div>
            </dl>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <Info icon={Mail} title="Confirmation Email">
              We are sending an email with your order details to <strong>{form.email}</strong>. You will get another one when we confirm your order.
            </Info>
            <Info icon={Truck} title={order.isPickup ? "Pickup" : "Estimated Delivery"}>
              {order.isPickup
                ? "We will let you know when your meal is ready."
                : "Delivery within 1–3 business days (same-day delivery available in some areas)."}
            </Info>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/" className="bg-yellow-500 hover:bg-yellow-600 text-gray-900 px-8 py-4 rounded-xl font-bold transition-colors">Continue Shopping</Link>
            <Link href={`/orders/${order.id}`} className="bg-white border border-gray-300 hover:border-[#266000] text-gray-900 px-8 py-4 rounded-xl font-bold transition-colors">
              View Order Status
            </Link>
          </div>

          <p className="mt-8 pt-8 border-t border-gray-200 text-sm text-gray-600">
            Need help?{" "}
            {email || phone ? (
              <>
                Contact us at {email && <a href={`mailto:${email}`} className={link}>{email}</a>}
                {email && phone && " or "}
                {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={link}>{phone}</a>}
              </>
            ) : (
              <Link href="/contact" className={link}>Contact us</Link>
            )}
          </p>
        </div>
      </div>
    </main>
  );
}
