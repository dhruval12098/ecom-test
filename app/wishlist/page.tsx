import type { Metadata } from "next";
import ApiService from "@/lib/api";
import { allProducts } from "@/lib/catalog";
import WishlistClient from "./WishlistClient";

export const revalidate = 60;
export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default async function WishlistPage() {
  const [categories, meals] = await Promise.all([ApiService.getCategoriesForCards(), ApiService.getSpecialCategoriesTree()]);
  return <WishlistClient products={allProducts([...categories, ...meals])} />;
}
