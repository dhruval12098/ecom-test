"use client";

import { Heart, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import ProductCard from "@/components/common/ProductCard";
import EmptyState from "@/components/ui/EmptyState";
import { mainVariant, type Product } from "@/lib/catalog";
import { findIn } from "@/lib/find";
import { useWishlist, wishKey } from "@/lib/wishlist";

const priceOf = (product: Product) => mainVariant(product)?.price ?? product.price;
const SORTS: Record<string, { label: string; compare?: (a: Product, b: Product) => number }> = {
  recent: { label: "Most Recent" },
  low: { label: "Price: Low to High", compare: (a, b) => priceOf(a) - priceOf(b) },
  high: { label: "Price: High to Low", compare: (a, b) => priceOf(b) - priceOf(a) },
  rating: { label: "Highest Rated", compare: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) }
};
const FIELD = "rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900";

export default function WishlistClient({ products }: { products: Product[] }) {
  const { saved, toggle } = useWishlist();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const byKey = new Map(products.map((product) => [wishKey(product), product]));
  const wished = saved.flatMap((key) => byKey.get(key) ?? []);
  const found = query.trim() ? findIn([wished.map((product) => ({ item: product, label: product.name }))], query).lists[0].found : [...wished];
  const { compare } = SORTS[sort];
  if (compare) found.sort(compare);

  return (
    <main className="min-h-screen bg-gray-50 py-6 md:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">Wishlist</h1>
          {wished.length > 0 && (
            <div className="flex flex-wrap gap-4">
              <input type="search" aria-label="Search wishlist" placeholder="Search wishlist..." value={query} onChange={(event) => setQuery(event.target.value)} className={FIELD} />
              <select aria-label="Sort wishlist" value={sort} onChange={(event) => setSort(event.target.value)} className={FIELD}>
                {Object.entries(SORTS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </div>
          )}
        </div>

        {!wished.length && <EmptyState icon={Heart} title="Your wishlist is empty" text="Press the heart on a product to save it here" action="Start Shopping" />}
        {wished.length > 0 && !found.length && <p className="text-gray-600">No saved products match your search.</p>}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
          {found.map((product) => (
            <div key={wishKey(product)}>
              <ProductCard product={product} />
              <button
                type="button"
                aria-label={`Remove ${product.name} from wishlist`}
                onClick={() => {
                  toggle(wishKey(product));
                  toast.info(`${product.name} removed from your wishlist`);
                }}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <X size={16} aria-hidden /> Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
