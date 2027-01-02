import { Star } from "lucide-react";
import type { Metadata } from "next";
import ReviewPages from "@/components/reviews/ReviewPages";
import ApiService from "@/lib/api";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Customer Reviews",
  description: "Read what customers say about Tulsi, the Indian grocery store in Ghent.",
  alternates: { canonical: "/reviews" }
};

const Stars = ({ value }: { value: number }) => (
  <div role="img" aria-label={`${value.toFixed(1)} out of 5 stars`} className="flex gap-[3px]">
    {[1, 2, 3, 4, 5].map((star) => (
      <div key={star} className="w-5 h-5 relative">
        <Star className="w-5 h-5 fill-gray-300 text-gray-300 absolute" />
        <div className="absolute inset-0 overflow-hidden" style={{ width: `${Math.round(Math.min(1, Math.max(0, value - star + 1)) * 100)}%` }}>
          <Star className="w-5 h-5 fill-[#FFD700] text-[#FFD700]" />
        </div>
      </div>
    ))}
  </div>
);

export default async function ReviewsPage() {
  const { reviews, summary } = await ApiService.getPublicReviews({ limit: 10 });
  const count = Number(summary?.count) || 0;
  const average = Number(summary?.avg_rating) || 0;

  return (
    <main className="mx-auto w-full max-w-7xl bg-white px-4 py-6 md:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 items-center">
        <div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl leading-snug mb-4 text-[#173A00] font-bold">What Customers Say</h1>
          <p className="text-sm md:text-base max-w-md text-gray-600">Real reviews from verified buyers who shopped with us.</p>
        </div>
        <div className="rounded-2xl border border-gray-200 p-5 sm:p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Overview</h2>
            <span className="text-xs px-3 py-1 rounded-full text-white bg-[#266000]">Reviews & Ratings</span>
          </div>
          <div className="flex justify-between items-center mb-4">
            <p className="text-4xl sm:text-5xl font-bold text-[#266000]">{count ? average.toFixed(1) : "–"}</p>
            <div className="flex flex-col items-center">
              <Stars value={average} />
              <p className="text-xs text-gray-600 mt-1">{count ? `Based on ${count} ${count === 1 ? "rating" : "ratings"}` : "No ratings yet"}</p>
            </div>
          </div>
          <div className="w-full h-px bg-gray-200 mb-4" />
          <ul className="space-y-3">
            {[5, 4, 3, 2, 1].map((stars) => {
              const votes = Number(summary?.by_stars?.[stars]) || 0;
              return (
                <li key={stars}>
                  <p className="flex justify-between mb-1 text-sm text-gray-800">
                    {stars} {stars === 1 ? "star" : "stars"} <span className="text-[#266000] font-semibold">{votes}</span>
                  </p>
                  <div aria-hidden className="w-full bg-gray-200 h-1 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-[#266000]" style={{ width: `${count ? (votes / count) * 100 : 0}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <h2 className="mt-8 mb-4 text-2xl sm:mt-12 sm:mb-6 sm:text-3xl md:mt-16 text-center font-bold text-gray-900">Customer Experiences</h2>
      <ReviewPages first={reviews} count={count} />
    </main>
  );
}
