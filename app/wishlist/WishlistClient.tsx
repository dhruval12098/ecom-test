"use client";

import { Heart, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import ProductCard from "@/components/common/ProductCard";
import { mainVariant, type Product, searchProducts } from "@/lib/catalog";
import { useWishlist, wishKey } from "@/lib/wishlist";

const priceOf = (product: Product) => mainVariant(product)?.price ?? product.price;
const SORTS: Record<string, { label: string; compare?: (a: Product, b: Product) => number }> = {
  recent: { label: "Most Recent" },
  low: { label: "Price: Low to High", compare: (a, b) => priceOf(a) - priceOf(b) },
  high: { label: "Price: High to Low", compare: (a, b) => priceOf(b) - priceOf(a) },
  rating: { label: "Highest Rated", compare: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) }
};
const FIELD = "rounded-lg border border-gray-400 bg-white px-4 py-2 text-gray-900";

export default function WishlistClient({ products }: { products: Product[] }) {
  const { saved, toggle } = useWishlist();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const byKey = new Map(products.map((product) => [wishKey(product), product]));
  const wished = saved.flatMap((key) => byKey.get(key) ?? []);
  const found = query.trim() ? searchProducts(wished, query) : [...wished];
  const { compare } = SORTS[sort];
  if (compare) found.sort(compare);

  return (
    <main className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Wishlist</h1>
          {wished.length > 0 && (
            <div className="flex flex-wrap gap-4">
              <input type="search" aria-label="Search wishlist" placeholder="Search wishlist..." value={query} onChange={(event) => setQuery(event.target.value)} className={FIELD} />
              <select aria-label="Sort wishlist" value={sort} onChange={(event) => setSort(event.target.value)} className={FIELD}>
                {Object.entries(SORTS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </div>
          )}
        </div>

        {!wished.length && (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <Heart className="mx-auto h-16 w-16 text-gray-400 mb-4" aria-hidden />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Your wishlist is empty</h2>
            <p className="text-gray-600 mb-6">Press the heart on a product to save it here</p>
            <Link href="/" className="inline-flex bg-[#266000] text-white px-6 py-3 rounded-lg font-medium hover:bg-[#1f4f00] transition-colors">
              Start Shopping
            </Link>
          </div>
        )}
        {wished.length > 0 && !found.length && <p className="text-gray-600">No saved products match your search.</p>}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
          {found.map((product) => (
            <div key={wishKey(product)}>
              <ProductCard product={product} size="compact" />
              <button
                type="button"
                aria-label={`Remove ${product.name} from wishlist`}
                onClick={() => {
                  toggle(wishKey(product));
                  toast.info(`${product.name} removed from your wishlist`);
                }}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white py-2 text-sm text-gray-700 hover:bg-gray-50"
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
