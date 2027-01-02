"use client";

import { ChevronDown, Search } from "lucide-react";
import { useState } from "react";

export type Faq = { id: string | number; question: string; answer: string };

/** The four topics and the words that belong to them. */
const TOPICS: [string, RegExp][] = [
  ["Ordering", /order|cart|coupon|pay|account/i],
  ["Shipping", /ship|deliver|pick ?up|arriv|track/i],
  ["Returns", /return|refund|exchange|cancel|damage/i],
  ["Products", /product|fresh|stock|expir|ingredient|organic|halal|vegetarian|spice/i]
];
const textOf = (faq: Faq) => `${faq.question} ${faq.answer}`;

export default function FaqList({ faqs }: { faqs: Faq[] }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [openId, setOpenId] = useState<Faq["id"] | null>(null);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const wanted = TOPICS.find(([name]) => name === topic)?.[1];
  const shown = faqs.filter((faq) => (!wanted || wanted.test(textOf(faq))) && words.every((word) => textOf(faq).toLowerCase().includes(word)));

  return (
    <>
      <div className="relative max-w-2xl mx-auto mb-5">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" aria-hidden />
        <input
          type="search"
          aria-label="Search for answers"
          placeholder="Search for answers..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="w-full bg-white pl-12 pr-4 py-4 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#266000]"
        />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {TOPICS.map(([name, pattern]) => (
          <button
            key={name}
            type="button"
            aria-pressed={topic === name}
            onClick={() => setTopic(topic === name ? null : name)}
            className={`rounded-2xl border border-gray-200 p-3 text-center transition-colors hover:border-gray-400 ${topic === name ? "bg-[#E7F1E7] ring-2 ring-[#266000]" : "bg-white"}`}
          >
            <span className="block font-medium text-gray-900">{name}</span>
            <span className="block text-sm text-gray-600">{faqs.filter((faq) => pattern.test(textOf(faq))).length} Qs</span>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {!shown.length && (
          <p role="status" className="bg-white rounded-2xl border border-gray-200 p-5 text-gray-600">{faqs.length ? "No answers found. Try another word or topic." : "No FAQs available."}</p>
        )}
        {shown.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div key={faq.id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
              <h2>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`answer-${faq.id}`}
                  onClick={() => setOpenId(isOpen ? null : faq.id)}
                  className="w-full flex justify-between items-center gap-4 px-5 py-4 text-left text-base font-medium text-gray-900"
                >
                  {faq.question}
                  <ChevronDown className={`h-5 w-5 shrink-0 text-gray-600 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden />
                </button>
              </h2>
              {/* Stays in the page while closed, so search engines can read it. */}
              <p id={`answer-${faq.id}`} hidden={!isOpen} className="px-6 pb-6 text-gray-600 whitespace-pre-line">{faq.answer}</p>
            </div>
          );
        })}
      </div>
    </>
  );
}
