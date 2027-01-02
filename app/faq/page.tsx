import type { Metadata } from "next";
import Link from "next/link";
import FaqList, { type Faq } from "@/components/content/FaqList";
import ApiService from "@/lib/api";
import { toJsonLd } from "@/lib/site";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Answers about ordering, delivery, returns and products at Tulsi, the Indian grocery store in Ghent.",
  alternates: { canonical: "/faq" }
};

export default async function FaqPage() {
  const faqs: Faq[] = await ApiService.getFaqs();
  return (
    <main className="min-h-screen bg-gray-50 py-6 md:py-10">
      {faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={toJsonLd({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } }))
          })}
        />
      )}
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-6">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">Frequently Asked Questions</h1>
          <p className="text-base text-gray-600 max-w-3xl mx-auto">Find answers to common questions about shopping with us</p>
        </div>
        <FaqList faqs={faqs} />
        <div className="mt-8 bg-white rounded-2xl border border-gray-200 p-6 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Still have questions?</h2>
          <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
            Can&apos;t find the answer you&apos;re looking for? Reach out to our customer support team for personalized assistance.
          </p>
          <Link href="/contact" className="inline-block bg-[#266000] text-white py-2.5 px-5 rounded-xl text-sm font-semibold hover:bg-[#1f4f00] transition-colors">Contact Support</Link>
        </div>
      </div>
    </main>
  );
}
