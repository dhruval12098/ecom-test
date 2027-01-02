import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import CategoryView from "@/components/catalog/CategoryView";
import ApiService from "@/lib/api";
import { findBySlug, fromPath } from "@/lib/catalog";

type Props = { params: Promise<{ category: string; subcategory: string }> };

export const revalidate = 60;
export const generateStaticParams = () => [];

const load = async ({ params }: Props) => {
  const parts = await params;
  const category = findBySlug(await ApiService.getCategoriesForCards(), parts.category);
  if (!category) notFound();
  if (parts.subcategory === "all") permanentRedirect(`/${category.slug}`);
  const sub = findBySlug(category.subcategories, parts.subcategory);
  if (!sub) notFound();
  return { category, sub, path: `/${category.slug}/${sub.slug}`, asked: `/${fromPath(parts.category)}/${fromPath(parts.subcategory)}` };
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { category, sub, path } = await load(props);
  return {
    title: `${sub.name} | ${category.name}`,
    description: `Buy ${sub.name} online at Tulsi, your Indian grocery store in Ghent. ${category.description ?? ""}`.trim(),
    alternates: { canonical: path }
  };
}

export default async function SubcategoryPage(props: Props) {
  const { category, sub, path, asked } = await load(props);
  if (asked !== path) permanentRedirect(path);
  return <CategoryView category={category} sub={sub} />;
}
