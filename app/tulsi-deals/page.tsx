import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumb from "@/components/catalog/Breadcrumb";
import ProductGrid from "@/components/catalog/ProductGrid";
import { plainButton } from "@/components/ui/styles";
import ApiService from "@/lib/api";
import { DEALS } from "@/lib/catalog";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Tulsi Deals",
  description: "Every product with a discount right now: Indian groceries at a lower price at Tulsi in Ghent.",
  alternates: { canonical: DEALS.href }
};

/** Fills itself: a product is here as long as it has a discount, and stays in its own category too. */
export default async function DealsPage() {
  const products = await ApiService.getDeals();
  return (
    <main className="min-h-screen bg-gray-50 fade-in">
      <Breadcrumb crumbs={[{ name: "Tulsi Deals", href: DEALS.href }]} />
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6">
          <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">Tulsi Deals</h1>
          <p className="mt-2 max-w-3xl text-sm text-gray-600 md:text-base">All products with a discount right now, in one place.</p>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-6 md:py-8">
        {products.length ? (
          <ProductGrid products={products} />
        ) : (
          <div className="py-12 text-center">
            <p className="mb-4 text-lg text-gray-600">There are no deals at the moment. Please come back soon.</p>
            <Link href="/" className={`${plainButton} inline-block`}>See all categories</Link>
          </div>
        )}
      </div>
    </main>
  );
}
