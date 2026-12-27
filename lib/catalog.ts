import type { Data } from "@/lib/api/client";

export interface Variant {
  id: number;
  name?: string | null;
  price: number;
  originalPrice?: number | null;
  discountPercentage?: string | null;
  stockQuantity?: number;
}

/** A product or meal the way every list, card and search shows it. */
export interface Product {
  id: number;
  name: string;
  slug: string;
  /** Path parts: /category/subcategory/slug. Meals use "special/..." as category. */
  category: string;
  subcategory: string;
  price: number;
  originalPrice: number | null;
  imageUrl: string | null;
  imageGallery?: string[] | null;
  discountPercentage: string | null;
  description?: string | null;
  rating?: number | null;
  inStock: boolean;
  stockQuantity?: number;
  weight?: string | null;
  mainVariantId?: number | null;
  variants: Variant[];
  isSpecial?: boolean;
  category_id?: number | null;
  subcategory_id?: number | null;
  bulk_order_limit?: number | null;
  preorder_only?: boolean | null;
  order_start_date?: string | null;
  order_end_date?: string | null;
  cutoff_time?: string | null;
  pickup_day?: string | null;
  pickup_time?: string | null;
  available_days?: string[] | null;
  label_name?: string | null;
  label_color?: string | null;
}

export interface Subcategory {
  id: number;
  name: string;
  slug: string;
  image?: string | null;
  description?: string | null;
  products: Product[];
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  image_url?: string | null;
  isSpecial?: boolean;
  pickup_only?: boolean | null;
  pickup_address?: string | null;
  subcategories: Subcategory[];
  /** Meals that sit directly in the category. */
  category_products?: Product[];
}

export interface PricePlan {
  product_type?: string | null;
  product_id?: number | null;
  special_product_id?: number | null;
  variant_id?: number | null;
  normal_price?: number | string | null;
  scheduled_price?: number | string | null;
  discount_percent?: number | string | null;
  schedule_type?: string | null;
}

/** The plan that runs now. The backend sends the newest first and uses the same rule when it charges. */
export const findPlan = (plans: PricePlan[], id: number | string, variantId?: number | string | null, isSpecial = false) =>
  plans.find((plan) => {
    if (isSpecial) return plan.product_type === "special" && Number(plan.special_product_id) === Number(id);
    return (
      (plan.product_type ?? "normal") === "normal" &&
      Number(plan.product_id) === Number(id) &&
      (!variantId || Number(plan.variant_id) === Number(variantId))
    );
  }) ?? null;

type Priced = { price: number; originalPrice?: number | null; discountPercentage?: string | null };

const withPlan = <T extends Priced>(item: T, plan: PricePlan | null): T => {
  const price = Number(plan?.scheduled_price ?? NaN);
  if (!plan || !Number.isFinite(price)) return item;
  const normal = Number(plan.normal_price ?? item.originalPrice ?? item.price);
  const isLower = normal > price;
  const percent = plan.discount_percent != null ? Number(plan.discount_percent) : isLower ? ((normal - price) / normal) * 100 : null;
  return {
    ...item,
    price,
    originalPrice: isLower ? normal : item.originalPrice,
    discountPercentage: percent === null ? item.discountPercentage : `${Math.round(percent)}%`
  };
};

/** Fills in what lists need: the path of the product and the price that counts now. */
export const toListed = (raw: Data, category: string, subcategory: string, plans: PricePlan[]): Product => {
  const product = {
    ...raw,
    slug: raw.slug && !/\s/.test(raw.slug) ? raw.slug : String(raw.id),
    category,
    subcategory,
    price: Number(raw.price) || 0,
    variants: ((raw.variants || []) as Variant[]).map((variant) =>
      withPlan({ ...variant, price: Number(variant.price) || 0 }, findPlan(plans, raw.id, variant.id))
    )
  } as Product;
  return product.variants.length ? product : withPlan(product, findPlan(plans, raw.id, null, product.isSpecial));
};

/** The variant a card shows and adds to the cart. */
export const mainVariant = (product: Product): Variant | null =>
  product.variants.find((variant) => Number(variant.id) === Number(product.mainVariantId)) ?? product.variants[0] ?? null;

export const productUrl = (product: Pick<Product, "category" | "subcategory" | "slug">) =>
  `/${product.category}/${product.subcategory}/${product.slug}`;

export const allProducts = (categories: Category[]): Product[] =>
  categories.flatMap((category) => [
    ...category.subcategories.flatMap((sub) => sub.products),
    ...(category.category_products ?? [])
  ]);

export const searchProducts = (products: Product[], query: string) => {
  const words = query.toLowerCase().trim();
  return words ? products.filter((product) => product.name.toLowerCase().includes(words)) : [];
};

/** Part of an address as text. A broken "%" must not crash the page. */
export const fromPath = (part = "") => {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
};

export const toSlug = (text: string) => text.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Also finds "Dry Fruits" when the slug is "dry-fruits", for old links. */
export const findBySlug = <T extends { slug: string }>(list: T[], part?: string): T | undefined => {
  const text = fromPath(part);
  return list.find((item) => item.slug === text) ?? list.find((item) => item.slug === toSlug(text));
};
