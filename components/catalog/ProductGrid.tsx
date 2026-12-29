"use client";

import { Suspense, useMemo, useSyncExternalStore } from "react";
import ProductCard from "@/components/common/ProductCard";
import { plainButton } from "@/components/ui/styles";
import { arrange, isAvailable, type Product, rangesOf, SORTS } from "@/lib/catalog";

// The choice lives in the address, so "back" from a product shows the same list again.
const CHANGED = "list-choice";
const subscribe = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
};
const readAddress = () => window.location.search;
const change = (changes: Record<string, string>) => {
  const params = new URLSearchParams(window.location.search);
  for (const [name, value] of Object.entries(changes)) {
    if (value) params.set(name, value);
    else params.delete(name);
  }
  const query = params.toString();
  window.history.replaceState(null, "", window.location.pathname + (query && `?${query}`));
  window.dispatchEvent(new Event(CHANGED));
};

const field = "h-10 min-w-0 rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900 hover:border-gray-900";

/** Products with sorting and filters. Without scripts, and for search engines, it is the full list. */
export default function ProductGrid({ products }: { products: Product[] }) {
  const address = useSyncExternalStore(subscribe, readAddress, () => "");
  const params = new URLSearchParams(address);
  const sort = params.get("sort") ?? "";
  const price = params.get("price") ?? "";
  const onlyInStock = params.get("stock") === "1";
  const shown = useMemo(() => arrange(products, { sort, price, onlyInStock }), [products, sort, price, onlyInStock]);
  const ranges = useMemo(() => rangesOf(products), [products]);
  const hasSoldOut = useMemo(() => products.some((product) => !isAvailable(product)), [products]);

  if (!products.length) return <p className="py-12 text-center text-lg text-gray-600">No products found</p>;

  return (
    <section>
      <h2 className="sr-only">Products</h2>
      <div className="mb-5 flex flex-wrap items-center gap-2 sm:gap-3">
        <p role="status" className="w-full text-sm text-gray-600 sm:mr-auto sm:w-auto">
          {shown.length === products.length ? shown.length : `${shown.length} of ${products.length}`} {products.length === 1 ? "product" : "products"}
        </p>
        {(hasSoldOut || onlyInStock) && (
          <label className={`${field} flex cursor-pointer items-center gap-2`}>
            <input type="checkbox" checked={onlyInStock} onChange={(event) => change({ stock: event.target.checked ? "1" : "" })} className="h-4 w-4 accent-[#266000]" />
            In stock only
          </label>
        )}
        {(ranges.length > 1 || price) && (
          <select aria-label="Price" value={ranges.some(({ value }) => value === price) ? price : ""} onChange={(event) => change({ price: event.target.value })} className={field}>
            <option value="">All prices</option>
            {ranges.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        )}
        {products.length > 1 && (
          <select aria-label="Sort by" value={SORTS.some(({ value }) => value === sort) ? sort : ""} onChange={(event) => change({ sort: event.target.value })} className={field}>
            {SORTS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        )}
      </div>

      {shown.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((product) => (
            <Suspense key={`${product.isSpecial}:${product.id}`}><ProductCard product={product} /></Suspense>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <p className="mb-4 text-gray-600">No products match these filters.</p>
          <button type="button" onClick={() => change({ price: "", stock: "" })} className={plainButton}>Clear filters</button>
        </div>
      )}
    </section>
  );
}
