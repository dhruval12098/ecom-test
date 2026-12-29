import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductView, { productMetadata } from "@/components/catalog/ProductView";
import ApiService from "@/lib/api";
import { allProducts, findBySlug, mainVariant, relatedTo, toListed, toSlug, fromPath } from "@/lib/catalog";

type Props = { params: Promise<{ category: string; subcategory: string; product: string }> };

export const revalidate = 60;
export const generateStaticParams = () => [];

const load = async ({ params }: Props) => {
  const slug = fromPath((await params).product);
  const byId = /^\d+$/.test(slug) && (await ApiService.getProductById(slug));
  const found = byId || (await ApiService.getProductBySlug(slug)) || (toSlug(slug) !== slug && (await ApiService.getProductBySlug(toSlug(slug))));
  if (!found) notFound();

  // The catalogue knows where the product belongs, whatever path was asked.
  const categories = await ApiService.getCategories();
  const place = allProducts(categories).find((product) => product.id === found.id);
  if (!place) notFound();
  const category = findBySlug(categories, place.category)!;
  const sub = findBySlug(category.subcategories, place.subcategory)!;
  // Prices without the running plan: the page itself shows the plan for the chosen variant.
  return { product: toListed(found, category.slug, sub.slug, []), category, sub };
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  return productMetadata((await load(props)).product);
}

export default async function ProductPage(props: Props) {
  const { product, category, sub } = await load(props);
  const [{ summary }, plan] = await Promise.all([
    ApiService.getProductReviews(product.id, { limit: 1 }),
    ApiService.getActiveSchedule(product.id, mainVariant(product)?.id)
  ]);
  return (
    <ProductView
      product={product}
      crumbs={[
        { name: category.name, href: `/${category.slug}` },
        { name: sub.name, href: `/${category.slug}/${sub.slug}` }
      ]}
      reviews={summary}
      plan={plan}
      related={relatedTo(product, category, sub)}
    />
  );
}
