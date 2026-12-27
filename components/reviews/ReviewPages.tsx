"use client";

import { useState } from "react";
import { toast } from "sonner";
import ApiService from "@/lib/api";
import ReviewCardsSection, { type PublicReview } from "./ReviewCardsSection";

const PAGE_SIZE = 10;
const button = "px-3 py-1.5 text-xs rounded-full border border-gray-400 text-gray-700 disabled:opacity-50";

/** The first page comes with the page itself; the others are asked for one at a time. */
export default function ReviewPages({ first, count }: { first: PublicReview[]; count: number }) {
  const [reviews, setReviews] = useState(first);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  const open = async (next: number) => {
    setIsLoading(true);
    const { reviews: found } = await ApiService.getPublicReviews({ limit: PAGE_SIZE, offset: (next - 1) * PAGE_SIZE });
    setIsLoading(false);
    if (!found.length) return void toast.error("The reviews could not be loaded. Please try again.");
    setReviews(found);
    setPage(next);
  };

  if (!reviews.length) return <p className="text-center text-sm text-gray-600">No reviews yet.</p>;
  return (
    <div aria-busy={isLoading}>
      <ReviewCardsSection reviews={reviews} />
      {pages > 1 && (
        <nav aria-label="Pages with reviews" className="flex items-center justify-center gap-2 mt-8">
          <button type="button" onClick={() => void open(page - 1)} disabled={isLoading || page === 1} className={button}>Prev</button>
          <span aria-live="polite" className="text-xs text-gray-600">Page {page} of {pages}</span>
          <button type="button" onClick={() => void open(page + 1)} disabled={isLoading || page === pages} className={button}>Next</button>
        </nav>
      )}
    </div>
  );
}
