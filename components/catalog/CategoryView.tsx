import { Truck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import ProductCard from "@/components/common/ProductCard";
import { allProducts, type Category, type Subcategory } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import Breadcrumb from "./Breadcrumb";

/** One category or one subcategory, of products or of meals. */
export default function CategoryView({ category, sub }: { category: Category; sub?: Subcategory }) {
  const base = `/${category.isSpecial ? "special/" : ""}${category.slug}`;
  const everything = allProducts([category]);
  const products = sub ? sub.products : everything;
  const tabs = [
    { name: "All", href: base, count: everything.length, isOpen: !sub },
    ...category.subcategories.map(({ name, slug, products: list }) => ({
      name,
      href: `${base}/${slug}`,
      count: list.length,
      isOpen: slug === sub?.slug
    }))
  ];

  return (
    <main className="min-h-screen bg-gray-50 fade-in">
      <Breadcrumb crumbs={[{ name: category.name, href: base }, ...(sub ? [{ name: sub.name, href: `${base}/${sub.slug}` }] : [])]} />

      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{sub?.name ?? category.name}</h1>
          {sub ? (
            <p className="text-lg text-gray-600">{sub.description || category.name} - {products.length} products</p>
          ) : (
            <p className={cn("text-gray-600", category.isSpecial ? "text-xs md:text-sm" : "text-lg")}>{category.description}</p>
          )}
          {!sub && (category.pickup_address || category.pickup_only) && (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-green-500 bg-green-50 px-4 py-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-green-500 bg-green-100">
                <Truck className="h-5 w-5 text-green-700" aria-hidden />
              </div>
              <div className="text-sm text-gray-800">
                <div className="font-semibold">{category.pickup_only ? "Pickup only" : "Pickup available"}</div>
                {category.pickup_address && <div className="text-xs text-gray-600">{category.pickup_address}</div>}
              </div>
            </div>
          )}
          {!sub && (
            <div className="mt-4 flex items-center space-x-4 text-sm text-gray-600">
              <span>{category.subcategories.length} Subcategories</span>
              <span>{products.length} Products</span>
            </div>
          )}
        </div>
      </header>

      <nav aria-label="Subcategories" className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex space-x-8 overflow-x-auto py-4">
            {tabs.map(({ name, href, count, isOpen }) => (
              <Link
                key={href}
                href={href}
                aria-current={isOpen ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap pb-2 px-1 border-b-2 font-medium text-sm transition-colors",
                  isOpen ? "border-green-700 text-green-700" : "border-transparent text-gray-600 hover:text-gray-800 hover:border-gray-300"
                )}
              >
                {name} ({count})
              </Link>
            ))}
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-3 sm:px-4 xl:px-[50px] py-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-gray-900">{sub?.name ?? "All Products"}</h2>
          <div className="text-sm text-gray-600">{products.length} products</div>
        </div>
        {products.length ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3 md:gap-4">
            {products.map((product) => (
              <Suspense key={product.id}><ProductCard product={product} size="compact" /></Suspense>
            ))}
          </div>
        ) : (
          <p className="text-center py-12 text-gray-600 text-lg">No products found</p>
        )}
      </div>
    </main>
  );
}
