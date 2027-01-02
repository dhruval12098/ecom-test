import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import CategoryView from "@/components/catalog/CategoryView";
import ApiService from "@/lib/api";
import { findBySlug, fromPath } from "@/lib/catalog";

type Props = { params: Promise<{ category: string }> };

export const revalidate = 60;
// Pages are made at the first visit and kept.
export const generateStaticParams = () => [];

const load = async ({ params }: Props) => {
  const { category: part } = await params;
  const category = findBySlug(await ApiService.getCategoriesForCards(), part);
  if (!category) notFound();
  return { category, part };
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { category } = await load(props);
  return {
    title: category.name,
    description: category.description || `${category.name}: authentic Indian groceries at Tulsi in Ghent.`,
    alternates: { canonical: `/${category.slug}` }
  };
}

export default async function CategoryPage(props: Props) {
  const { category, part } = await load(props);
  if (fromPath(part) !== category.slug) permanentRedirect(`/${category.slug}`);
  return <CategoryView category={category} />;
}
