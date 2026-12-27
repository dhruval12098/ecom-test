import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryView from "@/components/catalog/CategoryView";
import ApiService from "@/lib/api";
import { findBySlug } from "@/lib/catalog";

type Props = { params: Promise<{ category: string }> };

export const revalidate = 60;
export const generateStaticParams = () => [];

const load = async ({ params }: Props) => {
  const category = findBySlug(await ApiService.getSpecialCategoriesTree(), (await params).category);
  if (!category) notFound();
  return category;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const category = await load(props);
  return {
    title: category.name,
    description: category.description || `${category.name}: fresh Indian meals from Tulsi in Ghent.`,
    alternates: { canonical: `/special/${category.slug}` }
  };
}

export default async function MealCategoryPage(props: Props) {
  return <CategoryView category={await load(props)} />;
}
