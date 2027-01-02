import type { Metadata } from "next";
import LeaveNewsletter from "@/components/welcome/LeaveNewsletter";

export const metadata: Metadata = { title: "Newsletter", robots: { index: false } };

export default function NewsletterPage() {
  return (
    <main className="min-h-[60vh] bg-gray-50 px-4 py-12 fade-in">
      <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Newsletter</h1>
        <LeaveNewsletter />
      </div>
    </main>
  );
}
