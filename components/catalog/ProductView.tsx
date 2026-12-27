import type { Metadata } from "next";
import ProductDetailsClient from "@/components/product/ProductDetailsClient";
import { mainVariant, type PricePlan, type Product, productUrl } from "@/lib/catalog";
import { siteUrl, toJsonLd } from "@/lib/site";
import Breadcrumb, { type Crumb } from "./Breadcrumb";

export const productMetadata = (product: Product): Metadata => {
  const description =
    product.description?.trim().slice(0, 300) || `Discover ${product.name} at Tulsi — authentic Indian groceries delivered in Ghent.`;
  const url = productUrl(product);
  const images = product.imageUrl ? [{ url: product.imageUrl, alt: product.name }] : undefined;
  return {
    title: product.name,
    description,
    alternates: { canonical: url },
    openGraph: { title: product.name, description, type: "website", url, images },
    twitter: { card: "summary_large_image", title: product.name, description, images }
  };
};

type Reviews = { count: number; avg_rating: number };

/** One product or meal. */
export default function ProductView({ product, crumbs, reviews, plan }: { product: Product; crumbs: Crumb[]; reviews: Reviews; plan: PricePlan | null }) {
  const variant = mainVariant(product);
  const price = Number(plan?.scheduled_price ?? variant?.price ?? product.price);
  const isInStock = variant ? (variant.stockQuantity ?? 1) > 0 : product.inStock;
  const url = productUrl(product);

  return (
    <main className="min-h-screen bg-white fade-in">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={toJsonLd({
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: product.description || undefined,
          image: product.imageUrl || undefined,
          offers: {
            "@type": "Offer",
            url: `${siteUrl}${url}`,
            priceCurrency: "EUR",
            price: price.toFixed(2),
            availability: `https://schema.org/${isInStock ? "InStock" : "OutOfStock"}`
          },
          aggregateRating: reviews.count
            ? { "@type": "AggregateRating", ratingValue: reviews.avg_rating.toFixed(1), reviewCount: reviews.count }
            : undefined
        })}
      />
      <Breadcrumb crumbs={[...crumbs, { name: product.name, href: url }]} />
      <ProductDetailsClient product={product} reviews={reviews} initialPlan={plan} />
    </main>
  );
}
