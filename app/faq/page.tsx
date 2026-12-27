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
    <main className="min-h-screen bg-gray-50 py-12">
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
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">Frequently Asked Questions</h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">Find answers to common questions about shopping with us</p>
        </div>
        <FaqList faqs={faqs} />
        <div className="mt-16 bg-white rounded-xl shadow-sm p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Still have questions?</h2>
          <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
            Can&apos;t find the answer you&apos;re looking for? Reach out to our customer support team for personalized assistance.
          </p>
          <Link href="/contact" className="inline-block bg-green-700 text-white py-3 px-6 rounded-lg font-medium hover:bg-green-800 transition-colors">Contact Support</Link>
        </div>
      </div>
    </main>
  );
}
