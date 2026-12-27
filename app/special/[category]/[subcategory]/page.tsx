import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import CategoryView from "@/components/catalog/CategoryView";
import ApiService from "@/lib/api";
import { findBySlug } from "@/lib/catalog";

type Props = { params: Promise<{ category: string; subcategory: string }> };

export const revalidate = 60;
export const generateStaticParams = () => [];

const load = async ({ params }: Props) => {
  const parts = await params;
  const category = findBySlug(await ApiService.getSpecialCategoriesTree(), parts.category);
  if (!category) notFound();
  if (parts.subcategory === "all") permanentRedirect(`/special/${category.slug}`);
  const sub = findBySlug(category.subcategories, parts.subcategory);
  if (!sub) notFound();
  return { category, sub };
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { category, sub } = await load(props);
  return {
    title: `${sub.name} | ${category.name}`,
    description: sub.description || category.description || `${sub.name}: fresh Indian meals from Tulsi in Ghent.`,
    alternates: { canonical: `/special/${category.slug}/${sub.slug}` }
  };
}

export default async function MealSubcategoryPage(props: Props) {
  return <CategoryView {...(await load(props))} />;
}
