"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import OrderCard from "@/components/orders/OrderCard";
import { card, mainButton, plainButton, textLink } from "@/components/ui/styles";
import ApiService from "@/lib/api";
import { isEmail } from "@/lib/checkout";
import type { OrderInList } from "@/lib/orders";

type Stage = "email" | "code" | "verified";

const input = "w-full border border-gray-300 rounded-xl bg-white px-4 py-2.5 text-sm focus:border-[#266000] focus:outline-none focus:ring-1 focus:ring-[#266000]";
const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Please try again.");

export default function GuestOrdersPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<Stage>("email");
  const [busy, setBusy] = useState<"send" | "check" | null>(null);
  const [orders, setOrders] = useState<OrderInList[]>([]);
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
    <main className="min-h-screen bg-gray-50 py-6 md:py-10">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Link href="/login" className={`${textLink} mb-6 inline-block text-sm`}>Back to login</Link>
        <div className={`${card} mb-6 p-5 sm:p-8`}>
          <h1 className="mb-2 text-2xl font-bold tracking-tight text-gray-900">Find your guest orders</h1>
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
            <button type="submit" disabled={busy !== null} className={stage === "email" ? mainButton : plainButton}>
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
              <button type="submit" disabled={busy !== null} className={mainButton}>
                {busy === "check" ? "Verifying..." : "View Orders"}
              </button>
            </form>
          )}
          {error && <p role="alert" className="text-sm text-red-700 mt-4">{error}</p>}
        </div>
        {stage === "verified" && !orders.length && <p role="status" className="text-sm text-gray-600">No orders found for this email.</p>}
        <ul className="space-y-4">{orders.map((order) => (
          <OrderCard key={order.id} order={order}><Link href={`/orders/${order.id}`} className={plainButton}>View Details</Link></OrderCard>
        ))}</ul>
      </div>
    </main>
  );
}
