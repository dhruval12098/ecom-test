import type { Metadata } from "next";
import Link from "next/link";
import ProductGrid from "@/components/catalog/ProductGrid";
import { mainButton } from "@/components/ui/styles";
import ApiService from "@/lib/api";
import { searchShop, toSearchable } from "@/lib/shop-search";

type Props = { searchParams: Promise<{ q?: string | string[] }> };

const readQuery = async ({ searchParams }: Props) => String([(await searchParams).q ?? ""].flat()[0] ?? "").trim().slice(0, 100);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const query = await readQuery(props);
  return { title: query ? `Search results for "${query}"` : "Search", robots: { index: false, follow: true } };
}

export default async function SearchPage(props: Props) {
  const query = await readQuery(props);
  const [categories, meals] = await Promise.all([ApiService.getCategoriesForCards(), ApiService.getSpecialCategoriesTree()]);
  const { products, shelves, isClosest } = searchShop(toSearchable([...categories, ...meals]), query);

  return (
    <main className="min-h-screen bg-gray-50 fade-in">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="break-words text-2xl font-bold text-gray-900 md:text-3xl">{query ? <>Search results for &quot;{query}&quot;</> : "Search products"}</h1>
        <form action="/search" role="search" className="mt-4 flex max-w-xl gap-2">
          <input
            key={query}
            type="search"
            name="q"
            aria-label="Search products"
            defaultValue={query}
            placeholder="Search for products"
            className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-gray-900"
          />
          <button type="submit" className={mainButton}>Search</button>
        </form>
        {isClosest && <p className="mt-4 text-sm text-gray-600">Nothing fits exactly. These come closest.</p>}
        {shelves.length > 0 && (
          <nav aria-label="Categories found" className="mt-4 flex flex-wrap gap-2">
            {shelves.slice(0, 6).map(({ key, name, href }) => (
              <Link key={key} href={href} className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-900 hover:border-gray-900">{name}</Link>
            ))}
          </nav>
        )}
        {query && <div className="mt-6"><ProductGrid products={products} /></div>}
      </div>
    </main>
  );
}
