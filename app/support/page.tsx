import type { Metadata } from "next";
import SupportForm from "@/components/content/SupportForm";

export const metadata: Metadata = {
  title: "Support",
  description: "Get help with an order, delivery, payment or your account at Tulsi.",
  alternates: { canonical: "/support" }
};

export default function SupportPage() {
  return (
    <main className="min-h-screen bg-linear-to-b from-white via-white to-gray-50 py-14">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900">Support Center</h1>
          <p className="mt-4 text-gray-600 text-lg">Tell us what you need help with. Our team will get back to you quickly.</p>
        </div>
        <div className="rounded-3xl border border-gray-200 bg-white p-6 md:p-10 shadow-sm"><SupportForm /></div>
      </div>
    </main>
  );
}
