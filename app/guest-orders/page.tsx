"use client";

import { CheckCircle2, Package } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import ApiService from "@/lib/api";
import { isEmail } from "@/lib/checkout";
import { formatCurrency } from "@/lib/currency";
import { STATUS_STYLES, statusLabel } from "@/lib/orders";

type Order = { id: number; order_code?: string; order_number?: string; created_at?: string; status?: string; total_amount?: number; items_count?: number };
type Stage = "email" | "code" | "verified";

const input = "w-full border border-gray-300 rounded-lg px-4 py-2 text-sm";
const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Please try again.");

const OrderCard = ({ order }: { order: Order }) => {
  const status = statusLabel(order.status);
  const count = Number(order.items_count || 0);
  return (
    <li className="bg-white border border-black rounded-2xl p-4 sm:p-6 hover:border-[#266000] transition-colors flex flex-col md:flex-row md:justify-between gap-4">
      <div>
        <h2 className="flex items-center gap-3 mb-2 text-base sm:text-lg font-bold text-gray-900">
          Order #{order.order_code || order.order_number || order.id}
          <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${STATUS_STYLES[status] ?? "bg-gray-50 text-gray-700 border-gray-200"}`}>{status}</span>
        </h2>
        <p className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-gray-600">
          <span className="flex items-center"><Package size={16} className="mr-1" aria-hidden />{count} {count === 1 ? "item" : "items"}</span>
          {order.created_at && <span>Placed on {new Date(order.created_at).toLocaleDateString()}</span>}
        </p>
      </div>
      <div className="flex flex-col md:items-end gap-4">
        <div className="text-xl sm:text-2xl font-bold text-gray-900">{formatCurrency(Number(order.total_amount || 0))}</div>
        <Link href={`/orders/${order.id}`} className="text-[#266000] font-semibold hover:underline text-sm">View Details</Link>
      </div>
    </li>
  );
};

export default function GuestOrdersPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<Stage>("email");
  const [busy, setBusy] = useState<"send" | "check" | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");

  const run = async (name: "send" | "check", work: () => Promise<void>) => {
    setBusy(name);
    setError("");
    try {
      await work();
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setBusy(null);
    }
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!isEmail(email)) return setError("Enter a valid email like name@example.com.");
    void run("send", async () => {
      await ApiService.requestGuestOrdersOtp(email.trim());
      setStage("code");
      toast.success("Verification code sent.");
    });
  };
  const check = (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim()) return setError("Enter the code from the email.");
    void run("check", async () => {
      setOrders(await ApiService.verifyGuestOrdersOtp({ email: email.trim(), code: code.trim() }));
      setStage("verified");
    });
  };

  return (
    <main className="min-h-screen bg-white py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <Link href="/login" className="mb-6 inline-block text-sm text-[#266000] font-semibold hover:underline">Back to login</Link>
        <div className="bg-white border border-black rounded-2xl p-6 sm:p-8 mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Find your guest orders</h1>
          <p className="text-sm text-gray-600 mb-6">Enter your email to receive a verification code. Use it to view your orders.</p>
          <form onSubmit={send} noValidate className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4">
            <div className="sm:col-span-2 relative">
              <input
                type="email"
                aria-label="Email address"
                placeholder="Email address"
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(event) => {
                  // Another address needs its own code.
                  setEmail(event.target.value);
                  setCode("");
                  setOrders([]);
                  setError("");
                  setStage("email");
                }}
                className={`${input} pr-10`}
              />
              {stage === "verified" && <CheckCircle2 role="img" aria-label="Verified" className="h-5 w-5 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" />}
            </div>
            <button type="submit" disabled={busy !== null} className="bg-black text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-70">
              {busy === "send" ? "Sending..." : stage === "email" ? "Send Code" : "Send New Code"}
            </button>
          </form>
          {stage === "code" && (
            <form onSubmit={check} noValidate className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <input
                aria-label="Verification code"
                placeholder="Verification code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={10}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className={`sm:col-span-2 ${input}`}
              />
              <button type="submit" disabled={busy !== null} className="bg-yellow-500 hover:bg-yellow-600 text-gray-900 px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-70">
                {busy === "check" ? "Verifying..." : "View Orders"}
              </button>
            </form>
          )}
          {error && <p role="alert" className="text-sm text-red-700 mt-4">{error}</p>}
        </div>
        {stage === "verified" && !orders.length && <p role="status" className="text-sm text-gray-600">No orders found for this email.</p>}
        <ul className="space-y-4">{orders.map((order) => <OrderCard key={order.id} order={order} />)}</ul>
      </div>
    </main>
  );
}
