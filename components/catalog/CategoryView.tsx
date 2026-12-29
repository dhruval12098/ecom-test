import { Store } from "lucide-react";
import Link from "next/link";
import { allProducts, type Category, type Subcategory } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import Breadcrumb from "./Breadcrumb";
import ProductGrid from "./ProductGrid";

/** One category or one subcategory, of products or of meals. */
export default function CategoryView({ category, sub }: { category: Category; sub?: Subcategory }) {
  const base = `/${category.isSpecial ? "special/" : ""}${category.slug}`;
  const everything = allProducts([category]);
  const products = sub ? sub.products : everything;
  const intro = sub ? sub.description : category.description;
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

      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 pt-6">
          <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">{sub?.name ?? category.name}</h1>
          {intro && <p className="mt-2 max-w-3xl text-sm text-gray-600 md:text-base">{intro}</p>}
          {!sub && (category.pickup_address || category.pickup_only) && (
            <div className="mt-4 inline-flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm">
              <Store className="h-5 w-5 shrink-0 text-[#266000]" aria-hidden />
              <div>
                <p className="font-semibold text-gray-900">{category.pickup_only ? "Pickup only" : "Pickup available"}</p>
                {category.pickup_address && <p className="text-xs text-gray-600">{category.pickup_address}</p>}
              </div>
            </div>
          )}
          <nav aria-label="Subcategories" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-5">
            {tabs.map(({ name, href, count, isOpen }) => (
              <Link
                key={href}
                href={href}
                aria-current={isOpen ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                  isOpen ? "border-[#266000] bg-[#266000] text-white" : "border-gray-300 bg-white text-gray-700 hover:border-gray-900"
                )}
              >
                {name} ({count})
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 md:py-8">
        <ProductGrid products={products} />
      </div>
    </main>
  );
}
