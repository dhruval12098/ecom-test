"use client";

import { useState } from "react";
import { card, section, sectionTitle } from "@/components/ui/styles";
import { FaChevronDown, FaChevronUp } from "react-icons/fa";

type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export default function FAQClient({ faqs }: { faqs: FaqItem[] }) {
  const [openId, setOpenId] = useState<number | null>(null);

  const toggleFAQ = (id: number) => {
    setOpenId(openId === id ? null : id);
  };

  return (
    <section className={`draw-later ${section}`}>
      <div className="mx-auto max-w-4xl px-4">
        <h2 className={sectionTitle}>
          Frequently Asked Questions
        </h2>
        <p className="-mt-3 mb-4 text-center text-sm text-gray-600 sm:-mt-5 sm:mb-6 sm:text-base">
          Find answers to common questions about our products and services
        </p>

        <div className={`${card} overflow-hidden`}>
          {faqs.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-500">No FAQs available.</div>
          ) : (
            faqs.map((faq, index) => (
              <div key={faq.id}>
                <button
                  onClick={() => toggleFAQ(index)}
                  aria-expanded={openId === index}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left sm:px-6 hover:bg-gray-50 transition-colors duration-200"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-gray-600 font-mono text-sm">
                      [{String(index + 1).padStart(2, "0")}]
                    </span>
                    <h3 className="text-base font-medium text-gray-900">{faq.question}</h3>
                  </div>
                  <div className="shrink-0 text-gray-600">
                    {openId === index ? (
                      <FaChevronUp className="text-lg" />
                    ) : (
                      <FaChevronDown className="text-lg" />
                    )}
                  </div>
                </button>

                <div
                  className={`overflow-hidden transition-all duration-300 ease-in-out ${
                    openId === index ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                  }`}
                >
                  <div className="px-4 pb-4 leading-relaxed text-gray-600 sm:px-6 sm:pl-[4.25rem]">
                    {faq.answer}
                  </div>
                </div>

                {index < faqs.length - 1 && <div className="border-b border-gray-200" />}
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
