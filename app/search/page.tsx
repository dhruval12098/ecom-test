import type { Metadata } from "next";
import ProductCard from "@/components/common/ProductCard";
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
      <div className="max-w-7xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-bold text-gray-900 break-words">{query ? <>Search results for &quot;{query}&quot;</> : "Search products"}</h1>
        <form action="/search" role="search" className="mt-4 flex max-w-xl gap-2">
          <input
            key={query}
            type="search"
            name="q"
            aria-label="Search products"
            defaultValue={query}
            placeholder="Search for products"
            className="min-w-0 flex-1 rounded-lg border border-gray-400 bg-white px-4 py-2 text-gray-900"
          />
          <button type="submit" className="rounded-lg bg-[#266000] px-5 py-2 font-semibold text-white hover:bg-[#1f4f00]">Search</button>
        </form>
        {query && <p className="text-gray-600 mt-4">{results.length} results</p>}
        {query && !results.length && <p className="mt-8 text-gray-600">No products found.</p>}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mt-8">
          {results.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </div>
    </main>
  );
}
