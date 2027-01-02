import { type Category, isAvailable, type Product } from "@/lib/catalog";
import { findIn, type Row } from "@/lib/find";

export type Shelf = { key: string; name: string; note: string; href: string };
export type Searchable = { products: Row<Product>[]; shelves: Row<Shelf>[] };

/** Everything a visitor can search: products, meals, categories and subcategories. */
export const toSearchable = (categories: Category[]): Searchable => {
  const products: Row<Product>[] = [];
  const shelves: Row<Shelf>[] = [];
  for (const category of categories) {
    const start = category.isSpecial ? `/special/${category.slug}` : `/${category.slug}`;
    const add = (product: Product, sub = "") =>
      products.push({
        item: product,
        label: product.name,
        more: [sub, category.name, product.weight, ...(product.variants ?? []).map(({ name }) => name)].filter(Boolean).join(" "),
        // What can be bought comes first.
        boost: isAvailable(product) ? 0 : -2
      });
    shelves.push({ item: { key: start, name: category.name, note: "Category", href: start }, label: category.name });
    for (const sub of category.subcategories) {
      const href = `${start}/${sub.slug}`;
      shelves.push({ item: { key: href, name: sub.name, note: `In ${category.name}`, href }, label: sub.name });
      sub.products.forEach((product) => add(product, sub.name));
    }
    category.category_products?.forEach((product) => add(product));
  }
  return { products, shelves };
};

/** The best first. `isClosest`: nothing fits exactly, these come near. */
export const searchShop = ({ products, shelves }: Searchable, query: string) => {
  const { lists: [forProducts, forShelves], isClosest } = findIn<Product | Shelf>([products, shelves], query);
  return { products: forProducts.found as Product[], shelves: forShelves.found as Shelf[], isClosest };
};
