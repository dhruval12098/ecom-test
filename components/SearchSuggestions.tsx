"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import ProductImage from "@/components/common/ProductImage";
import ApiService from "@/lib/api";
import { allProducts, mainVariant, type Product, productUrl, searchProducts } from "@/lib/catalog";
import { formatCurrency } from "@/lib/currency";

/** The search field in the header. Products load when someone starts to search, not with every page. */
export default function SearchSuggestions() {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const found = searchProducts(products ?? [], query).slice(0, 8);
  const isShown = isOpen && Boolean(query.trim());

  const load = () => {
    if (products) return;
    setHasFailed(false);
    ApiService.getCategories().then(
      (categories) => {
        setProducts(allProducts(categories));
        setHasFailed(!categories.length);
      },
      () => setHasFailed(true)
    );
  };

  useEffect(() => {
    const onClick = (event: MouseEvent) => !box.current?.contains(event.target as Node) && setIsOpen(false);
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!query.trim()) {
      box.current?.querySelector("input")?.focus();
      return;
    }
    setIsOpen(false);
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div
      className="relative"
      ref={box}
      onKeyDown={(event) => event.key === "Escape" && setIsOpen(false)}
      onBlur={(event) => event.relatedTarget && !box.current?.contains(event.relatedTarget) && setIsOpen(false)}
    >
      <form action="/search" role="search" onSubmit={submit}>
        <input
          type="search"
          name="q"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
            load();
          }}
          onFocus={() => {
            setIsOpen(true);
            load();
          }}
          aria-label="Search for products"
          aria-controls={listId}
          placeholder="Search for products"
          className="w-full bg-gray-200 rounded-full px-6 py-3 text-sm outline-none focus:ring-2 focus:ring-green-700 pl-12"
          autoComplete="off"
        />
        <button type="submit" aria-label="Search" className="absolute left-2 top-1 p-2.5 text-gray-600">
          <Search className="h-5 w-5" aria-hidden />
        </button>
      </form>

      <div id={listId} aria-live="polite">
        {isShown && (
          <div className="absolute z-50 mt-2 w-full bg-white shadow-xl rounded-lg border border-gray-200 max-h-96 overflow-y-auto">
            {found.map((product) => {
              const variant = mainVariant(product);
              const discount = variant?.discountPercentage || product.discountPercentage;
              return (
                <Link
                  key={product.id}
                  href={productUrl(product)}
                  prefetch={false}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center p-4 hover:bg-green-50 focus:bg-green-50 border-b border-gray-100 last:border-b-0 transition-colors"
                >
                  <span className="w-16 h-16 rounded-md overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                    <ProductImage src={product.imageUrl} alt="" sizes="64px" />
                  </span>
                  <span className="ml-4 flex-1 min-w-0">
                    <span className="block font-medium text-gray-900 truncate">{product.name}</span>
                    <span className="block text-sm text-green-700 font-semibold mt-1">{formatCurrency(variant?.price ?? product.price)}</span>
                    {product.weight && <span className="block text-xs text-gray-600 mt-1">{product.weight}</span>}
                  </span>
                  {discount && <span className="ml-2 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded whitespace-nowrap">{discount}</span>}
                </Link>
              );
            })}
            {!found.length && (
              <p className="p-4 text-gray-600 text-center break-words">
                {hasFailed ? "Search is not available right now. Please try again." : products ? <>No products found for &quot;{query}&quot;</> : "Loading suggestions..."}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
