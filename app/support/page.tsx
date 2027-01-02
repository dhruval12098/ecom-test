import type { Metadata } from "next";
import SupportForm from "@/components/content/SupportForm";

export const metadata: Metadata = {
  title: "Support",
  description: "Get help with an order, delivery, payment or your account at Tulsi.",
  alternates: { canonical: "/support" }
};

export default function SupportPage() {
  return (
    <main className="min-h-screen bg-linear-to-b from-white via-white to-gray-50 py-6 md:py-10">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-5">
          <h1 className="text-3xl font-bold text-gray-900 md:text-4xl">Support Center</h1>
          <p className="mt-2 text-gray-600">Tell us what you need help with. Our team will get back to you quickly.</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 md:p-8"><SupportForm /></div>
      </div>
    </main>
  );
}
