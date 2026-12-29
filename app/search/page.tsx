import type { Metadata } from "next";
import ProductGrid from "@/components/catalog/ProductGrid";
import { mainButton } from "@/components/ui/styles";
import ApiService from "@/lib/api";
import { allProducts, searchProducts } from "@/lib/catalog";

type Props = { searchParams: Promise<{ q?: string | string[] }> };

const readQuery = async ({ searchParams }: Props) => String([(await searchParams).q ?? ""].flat()[0] ?? "").trim().slice(0, 100);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const query = await readQuery(props);
  return { title: query ? `Search results for "${query}"` : "Search", robots: { index: false, follow: true } };
}

export default async function SearchPage(props: Props) {
  const query = await readQuery(props);
  const results = searchProducts(allProducts(await ApiService.getCategories()), query);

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
        {query && <div className="mt-6"><ProductGrid products={results} /></div>}
      </div>
    </main>
  );
}
