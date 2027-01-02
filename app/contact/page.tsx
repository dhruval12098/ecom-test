import { Clock, Mail, MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { section } from "@/components/ui/styles";
import ContactForm from "@/components/content/ContactForm";
import ShopMap from "@/components/content/ShopMap";
import ApiService from "@/lib/api";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Contact",
  description: "Questions about your order or our products? Contact Tulsi, the Indian grocery store in Ghent.",
  alternates: { canonical: "/contact" }
};

const REASONS = [
  ["Fresh & Organic Products", "Curated from trusted suppliers for consistent quality"],
  ["Fast Delivery", "Same-day delivery available in select areas"],
  ["Best Prices", "Transparent pricing with no hidden charges"],
  ["24/7 Support", "Friendly support whenever you need help"]
];
const yellow = "bg-yellow-500 hover:bg-yellow-600 text-gray-900 rounded-xl font-bold text-base transition-colors";

/** The lines from Contact in the admin; without those, what the store settings say. */
const linesOf = (lines: unknown, ...others: unknown[]) => {
  const own = (Array.isArray(lines) ? lines : []).map(String).filter((line) => line.trim());
  return own.length ? own : others.filter(Boolean).map(String);
};

export default async function ContactPage() {
  const [info, settings] = await Promise.all([ApiService.getContactInfo(), ApiService.getSettings()]);
  const place = linesOf(info?.visit_store_lines, settings?.address || "Ghent, Belgium");
  const cards = [
    { icon: MapPin, title: "Visit Our Store", lines: place },
    { icon: Mail, title: "Email Us", lines: linesOf(info?.email_lines, settings?.support_email || settings?.store_email) },
    { icon: Phone, title: "Call Us", lines: linesOf(info?.phone_lines, settings?.phone) },
    { icon: Clock, title: "Business Hours", lines: linesOf(info?.hours_lines) }
  ].filter(({ lines }) => lines.length);

  return (
    <main className="min-h-screen bg-white fade-in">
      <section className={`px-4 text-center ${section}`}>
        <h1 className="mb-3 text-3xl font-bold text-gray-900 md:text-4xl">Get in Touch</h1>
        <p className="text-base text-gray-600 leading-relaxed max-w-3xl mx-auto">
          Have a question about our products or services? We&apos;re here to help! Reach out to us and we&apos;ll get back to you as soon as possible.
        </p>
      </section>

      <section className={`bg-gray-50 ${section}`}>
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {cards.map(({ icon: Icon, title, lines }) => (
            <div key={title} className="bg-white border border-gray-200 rounded-2xl p-5">
              <div className="w-12 h-12 bg-[#266000]/10 rounded-2xl flex items-center justify-center mb-3">
                <Icon className="h-6 w-6 text-[#266000]" aria-hidden />
              </div>
              <h2 className="text-lg font-bold text-gray-900 mb-2">{title}</h2>
              {lines.map((line) => <p key={line} className="text-gray-600 text-sm leading-relaxed mb-1 break-words">{line}</p>)}
            </div>
          ))}
        </div>
      </section>

      <section className={section}>
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2 sm:text-3xl">Send Us a Message</h2>
            <p className="text-gray-600 mb-5">Fill out the form below and our team will get back to you within 24 hours.</p>
            <ContactForm />
          </div>
          <div className="border border-gray-200 rounded-2xl p-5 sm:p-6 self-start">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Why Choose Tulsi?</h2>
            <ul className="space-y-4">
              {REASONS.map(([title, text]) => (
                <li key={title} className="flex items-start gap-3">
                  <span aria-hidden className="w-6 h-6 rounded-full bg-[#266000] text-white text-xs flex items-center justify-center shrink-0 mt-1">✓</span>
                  <div>
                    <h3 className="font-bold text-gray-900 mb-1">{title}</h3>
                    <p className="text-gray-600 text-sm">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className={`bg-gray-50 ${section}`}>
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-4 sm:mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-2 sm:text-3xl">Visit Our Store</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">Visit our store in Ghent. Our friendly staff is ready to help you find authentic Indian essentials.</p>
          </div>
          <ShopMap address={settings?.address?.trim() || place.join(", ")} />
        </div>
      </section>

      <section className={`px-4 ${section}`}>
        <div className="max-w-4xl mx-auto border border-gray-200 rounded-2xl p-6 text-center sm:p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2 sm:text-3xl">Ready to Get Started?</h2>
          <p className="text-gray-600 mb-5 max-w-2xl mx-auto">Join thousands of happy customers enjoying fresh, organic products delivered right to their doorstep.</p>
          <Link href="/" className={`${yellow} inline-block px-8 py-3`}>Start Shopping</Link>
        </div>
      </section>
    </main>
  );
}
