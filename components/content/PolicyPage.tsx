import type { Metadata } from "next";
import ApiService from "@/lib/api";

/** Title and address of a policy page, for search engines. */
export const policyMetadata = (slug: string, title: string): Metadata => ({
  title,
  description: `${title} of Tulsi, the Indian grocery store in Ghent.`,
  alternates: { canonical: `/${slug}` }
});

const showDate = (value?: string | null) => {
  const date = new Date(value || "");
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric", timeZone: "Europe/Brussels" });
};

/** A text the shop writes itself under Docs in the admin. */
export default async function PolicyPage({ slug, title }: { slug: string; title: string }) {
  const doc = await ApiService.getDoc(slug);
  const updated = showDate(doc?.updated_at);
  return (
    <main className="min-h-screen bg-white py-6 md:py-10 fade-in">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-5">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 md:text-4xl">{doc?.title || title}</h1>
          {updated && <p className="text-gray-600">Last updated: {updated}</p>}
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-8 whitespace-pre-line break-words text-gray-600">
          {doc?.content || "Content will be available soon."}
        </div>
      </div>
    </main>
  );
}
