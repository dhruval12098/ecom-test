import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductView, { productMetadata } from "@/components/catalog/ProductView";
import ApiService from "@/lib/api";
import { allProducts, findBySlug, fromPath, relatedTo } from "@/lib/catalog";

type Props = { params: Promise<{ category: string; subcategory: string; product: string }> };

export const revalidate = 60;
export const generateStaticParams = () => [];

const load = async ({ params }: Props) => {
  const parts = await params;
  const category = findBySlug(await ApiService.getSpecialCategoriesTree(), parts.category);
  const meals = category ? allProducts([category]) : [];
  const product = findBySlug(meals, parts.product) ?? meals.find((meal) => String(meal.id) === fromPath(parts.product));
  if (!category || !product) notFound();
  return { category, product, sub: category.subcategories.find((item) => item.slug === product.subcategory) };
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  return productMetadata((await load(props)).product);
}

export default async function MealPage(props: Props) {
  const { category, product, sub } = await load(props);
  const base = `/special/${category.slug}`;
  return (
    <ProductView
      product={product}
      crumbs={[{ name: category.name, href: base }, ...(sub ? [{ name: sub.name, href: `${base}/${sub.slug}` }] : [])]}
      reviews={{ count: 0, avg_rating: 0 }}
      plan={await ApiService.getActiveSchedule(product.id, null, { isSpecial: true })}
      related={relatedTo(product, category, sub)}
    />
  );
}
