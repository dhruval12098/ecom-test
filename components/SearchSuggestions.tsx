"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import ProductImage from "@/components/common/ProductImage";
import ApiService from "@/lib/api";
import { isAvailable, mainVariant, productUrl } from "@/lib/catalog";
import { formatCurrency } from "@/lib/currency";
import { markFound } from "@/lib/find";
import { type Searchable, searchShop, toSearchable } from "@/lib/shop-search";

const LINE = "flex items-center border-b border-gray-100 px-4 hover:bg-green-50 focus:bg-green-50 focus:outline-none transition-colors";

/** The name, with the letters that were typed in green. */
const Marked = ({ name, query }: { name: string; query: string }) =>
  markFound(name, query).map(({ text, isHit }, index) => (isHit ? <mark key={index} className="bg-transparent text-green-800 underline decoration-green-700/40 underline-offset-2">{text}</mark> : text));

/** The search field in the header. Products load when someone starts to search, not with every page. */
export default function SearchSuggestions() {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [shop, setShop] = useState<Searchable | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const text = query.trim().slice(0, 100);
  const found = useMemo(() => (shop && text ? searchShop(shop, text) : null), [shop, text]);
  const products = found?.products.slice(0, 7) ?? [];
  const shelves = found?.shelves.slice(0, 3) ?? [];
  const isShown = isOpen && Boolean(text);
  const resultsUrl = `/search?q=${encodeURIComponent(text)}`;

  const load = () => {
    if (shop) return;
    setHasFailed(false);
    Promise.all([ApiService.getCategoriesForCards(), ApiService.getSpecialCategoriesTree()]).then(
      ([categories, meals]) => {
        // Without an answer the next letter tries again.
        if (categories.length) setShop(toSearchable([...categories, ...meals]));
        else setHasFailed(true);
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
    if (!text) {
      box.current?.querySelector("input")?.focus();
      return;
    }
    setIsOpen(false);
    router.push(resultsUrl);
  };

  /** The arrow keys walk from the field through the list and back. */
  const press = (event: KeyboardEvent) => {
    if (event.key === "Escape") setIsOpen(false);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || !isShown) return;
    const stops = [...(box.current?.querySelectorAll<HTMLElement>("input, [data-found]") ?? [])];
    const at = stops.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    event.preventDefault();
    stops[(at + step + stops.length) % stops.length].focus();
  };

  return (
    <div
      className="sm:relative"
      ref={box}
      onKeyDown={press}
      onBlur={(event) => event.relatedTarget && !box.current?.contains(event.relatedTarget) && setIsOpen(false)}
    >
      <form action="/search" role="search" onSubmit={submit} className="relative">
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
          placeholder="Search"
          className="h-11 w-full rounded-full bg-gray-200 pl-9 pr-3 text-base outline-none focus:ring-2 focus:ring-green-700 sm:pl-12 sm:pr-6 sm:text-sm"
          autoComplete="off"
        />
        <button type="submit" aria-label="Search" className="absolute left-0 top-0 flex h-11 w-9 items-center justify-center text-gray-600 sm:left-2">
          <Search className="h-5 w-5" aria-hidden />
        </button>
      </form>

      <div id={listId} aria-live="polite">
        {isShown && (
          <div className="absolute inset-x-4 top-full z-50 max-h-[70dvh] overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-xl sm:inset-x-0 sm:mt-2">
            {found?.isClosest && <p className="border-b border-gray-100 px-4 py-2 text-xs text-gray-600">Nothing fits exactly. These come closest.</p>}
            {shelves.map(({ key, name, note, href }) => (
              <Link key={key} href={href} prefetch={false} data-found onClick={() => setIsOpen(false)} className={`${LINE} gap-3 py-3`}>
                <Search className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
                <span className="min-w-0 flex-1 truncate font-medium text-gray-900"><Marked name={name} query={text} /></span>
                <span className="max-w-[45%] shrink-0 truncate text-xs text-gray-600">{note}</span>
              </Link>
            ))}
            {products.map((product) => {
              const variant = mainVariant(product);
              const discount = variant?.discountPercentage || product.discountPercentage;
              return (
                <Link key={`${product.isSpecial ? "meal" : "product"} ${product.id}`} href={productUrl(product)} prefetch={false} data-found onClick={() => setIsOpen(false)} className={`${LINE} gap-3 py-2.5`}>
                  <span className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-gray-200 bg-gray-100">
                    <ProductImage src={product.imageUrl} alt="" sizes="48px" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-medium text-gray-900"><Marked name={product.name} query={text} /></span>
                    <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-sm">
                      <span className="font-semibold text-green-700">{formatCurrency(variant?.price ?? product.price)}</span>
                      {product.weight && <span className="text-xs text-gray-600">{product.weight}</span>}
                      {!isAvailable(product) && <span className="text-xs text-gray-600">Sold out</span>}
                    </span>
                  </span>
                  {discount && <span className="whitespace-nowrap rounded bg-red-600 px-2 py-1 text-xs font-bold text-white">{discount}</span>}
                </Link>
              );
            })}
            {found && found.products.length > 0 && (
              <Link href={resultsUrl} prefetch={false} data-found onClick={() => setIsOpen(false)} className={`${LINE} justify-center border-b-0 py-3 text-sm font-semibold text-green-800`}>
                {found.products.length === 1 ? "See the result" : `See all ${found.products.length} results`}
              </Link>
            )}
            {!products.length && !shelves.length && (
              <p className="break-words p-4 text-center text-gray-600">
                {hasFailed ? "Search is not available right now. Please try again." : shop ? <>No products found for &quot;{text}&quot;</> : "Loading suggestions..."}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
