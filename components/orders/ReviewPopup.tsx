"use client";

import { Star, X } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import Dialog from "@/components/ui/Dialog";
import { useAuth } from "@/contexts/AuthContext";
import ApiService from "@/lib/api";

type Item = { id: number; product_id: number; product_name?: string | null };
type Order = { id: number; customer_name?: string | null; customer_email?: string | null; items: Item[] };

export default function ReviewPopup({ order, onClose }: { order: Order; onClose: () => void }) {
  const { user } = useAuth();
  const [itemId, setItemId] = useState(order.items[0].id);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [done, setDone] = useState<number[]>([]);
  const isDone = done.includes(itemId);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      await ApiService.submitProductReview({
        auth_user_id: user?.id ?? null,
        product_id: order.items.find((item) => item.id === itemId)?.product_id,
        order_id: order.id,
        order_item_id: itemId,
        reviewer_name: order.customer_name || null,
        reviewer_email: order.customer_email || null,
        rating,
        review_text: text
      });
      toast.success("Review submitted");
      setDone([...done, itemId]);
      setText("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit review");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog label="Rate Your Purchase" onClose={onClose} className="max-w-2xl border-gray-200">
      <form onSubmit={submit} className="p-6 text-left space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-gray-900 flex items-center gap-3">
            <span className="w-10 h-10 bg-gray-50 border border-gray-300 rounded-full flex items-center justify-center">
              <Star className="h-5 w-5 text-[#266000]" aria-hidden />
            </span>
            Rate Your Purchase
          </h2>
          <button type="button" aria-label="Close review" onClick={onClose} className="p-2 rounded-lg text-gray-600 hover:bg-gray-100">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div role="group" aria-label="Purchased items" className="flex flex-wrap gap-2">
          {order.items.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === itemId}
              onClick={() => setItemId(item.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${item.id === itemId ? "bg-black text-white border-black" : "bg-white text-gray-700 border-gray-300"}`}
            >
              {item.product_name || "Item"}
            </button>
          ))}
        </div>
        {isDone ? (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Review submitted. Thank you!</p>
        ) : (
          <>
            <div role="group" aria-label="Your rating" className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
                  aria-pressed={rating === star}
                  onClick={() => setRating(star)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${rating >= star ? "bg-yellow-400 text-gray-900" : "bg-gray-100 text-gray-500"}`}
                >
                  <Star className="h-4 w-4" fill={rating >= star ? "currentColor" : "none"} aria-hidden />
                </button>
              ))}
            </div>
            <textarea
              aria-label="Your review"
              value={text}
              maxLength={2000}
              onChange={(event) => setText(event.target.value)}
              placeholder="Share your experience..."
              rows={3}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#266000]"
            />
          </>
        )}
        <div className="flex flex-col-reverse sm:flex-row justify-between gap-3">
          <button type="button" onClick={onClose} className="px-5 py-2 rounded-lg border border-gray-300 text-gray-900 text-sm font-semibold">
            {done.length ? "Close" : "Skip for now"}
          </button>
          {!isDone && (
            <button type="submit" disabled={isSaving} className="px-5 py-2 rounded-lg bg-black text-white text-sm font-semibold disabled:opacity-60">
              {isSaving ? "Submitting..." : "Submit Review"}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
