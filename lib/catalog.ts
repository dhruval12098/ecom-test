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
  /** The size this card is about, when it is not the usual one. Its link opens that size. */
  shownVariantId?: number | null;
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

/** The price a card shows. */
export const shownPrice = (product: Product) => mainVariant(product)?.price ?? product.price;

/** Whether the choice on the card can be bought. */
export const isAvailable = (product: Product) => {
  const variant = mainVariant(product);
  return variant ? (variant.stockQuantity ?? 1) > 0 : product.inStock;
};

export const SORTS = [
  { value: "", label: "Featured" },
  { value: "price-up", label: "Price: low to high" },
  { value: "price-down", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" }
];
/** From (included) and up to (not included), in euros. */
export const PRICE_RANGES = [
  { value: "0-2", label: "Under €2", from: 0, to: 2 },
  { value: "2-5", label: "€2 to €5", from: 2, to: 5 },
  { value: "5-10", label: "€5 to €10", from: 5, to: 10 },
  { value: "10-", label: "€10 and more", from: 10, to: Infinity }
];
export interface ListChoice { sort: string; price: string; onlyInStock: boolean }

const isInRange = (product: Product, { from, to }: { from: number; to: number }) => shownPrice(product) >= from && shownPrice(product) < to;
/** Only the price ranges that have products. */
export const rangesOf = (products: Product[]) => PRICE_RANGES.filter((range) => products.some((product) => isInRange(product, range)));

/** The products in the order and with the filters the customer chose. Unknown choices change nothing. */
export const arrange = (products: Product[], { sort, price, onlyInStock }: ListChoice) => {
  const range = PRICE_RANGES.find(({ value }) => value === price);
  const list = products.filter((product) => (!onlyInStock || isAvailable(product)) && (!range || isInRange(product, range)));
  if (sort === "price-up") list.sort((a, b) => shownPrice(a) - shownPrice(b));
  if (sort === "price-down") list.sort((a, b) => shownPrice(b) - shownPrice(a));
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
};

/** Other products to show below this one: first from the same shelf, then from the rest of the category. */
export const relatedTo = (product: Pick<Product, "id">, category: Category, sub?: Subcategory, most = 5) => {
  const seen = new Set([product.id]);
  return [...(sub?.products ?? []), ...allProducts([category])]
    .filter((other) => isAvailable(other) && !seen.has(other.id) && Boolean(seen.add(other.id)))
    .slice(0, most);
};

export const productUrl = (product: Pick<Product, "category" | "subcategory" | "slug">) =>
  `/${product.category}/${product.subcategory}/${product.slug}`;

/** The page that collects every product with a discount. */
export const DEALS = { name: "Tulsi Deals", href: "/tulsi-deals" };

/** The products that are a deal now, each shown with the size that has the discount. The backend decides which ones. */
export const pickDeals = (products: Product[], deals: Array<{ product_id: number; variant_id: number | null }>): Product[] => {
  const byId = new Map(products.map((product) => [Number(product.id), product]));
  return deals.flatMap(({ product_id: id, variant_id: variantId }) => {
    const product = byId.get(Number(id));
    const variant = variantId && product?.variants.find((item) => Number(item.id) === Number(variantId));
    if (!product || (variantId && !variant)) return [];
    return [variant ? { ...product, mainVariantId: variant.id, shownVariantId: variant.id, weight: variant.name } : product];
  });
};

export const allProducts = (categories: Category[]): Product[] =>
  categories.flatMap((category) => [
    ...category.subcategories.flatMap((sub) => sub.products),
    ...(category.category_products ?? [])
  ]);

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
