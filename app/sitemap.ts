import type { MetadataRoute } from "next";
import ApiService from "@/lib/api";
import { type Category, productUrl } from "@/lib/catalog";
import { siteUrl } from "@/lib/site";

export const revalidate = 3600;

const FIXED = ["", "/about", "/contact", "/reviews", "/support", "/faq", "/privacy-policy", "/terms-and-conditions", "/shipping-delivery-policy", "/returns", "/cookie-policy", "/tulsi-deals"];

const pagesOf = (categories: Category[], start = "") =>
  categories.flatMap((category) => [
    `${start}/${category.slug}`,
    ...category.subcategories.flatMap((sub) => [`${start}/${category.slug}/${sub.slug}`, ...sub.products.map(productUrl)])
  ]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, meals] = await Promise.all([ApiService.getCategoriesForCards(), ApiService.getSpecialCategoriesTree()]);
  const paths = new Set([...FIXED, ...pagesOf(categories), ...pagesOf(meals, "/special")]);
  return [...paths].map((path) => ({ url: `${siteUrl}${path}` }));
}
