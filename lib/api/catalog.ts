import { allProducts, type Category, findPlan, pickDeals, type PricePlan, type Product, toListed } from "@/lib/catalog";
import { ApiError, type Data, forget, read, readOr } from "./client";

const toNumber = (value: Data) => (value === undefined || value === null || value === "" ? undefined : Number(value));

/** The backend sends products with short_names or longNames, depending on the route. Pages get one form. */
const toProduct = (raw: Data): Data => {
  if (!raw) return raw;
  const stockQuantity = toNumber(raw.stockQuantity ?? raw.stock_quantity);
  const hasStock = !Number.isFinite(stockQuantity) || Number(stockQuantity) > 0;
  const imageGallery = [raw.imageGallery, raw.image_gallery].find(Array.isArray) || [];
  return {
    ...raw,
    imageUrl: raw.imageUrl || raw.image_url || raw.image || imageGallery[0] || null,
    imageGallery,
    stockQuantity,
    inStock: Boolean(raw.inStock ?? raw.in_stock ?? true) && hasStock,
    originalPrice: raw.originalPrice ?? raw.original_price ?? null,
    discountPercentage: raw.discountPercentage ?? raw.discount_percentage ?? null,
    mainVariantId: raw.mainVariantId ?? raw.main_variant_id ?? null,
    variants: Array.isArray(raw.variants)
      ? raw.variants.map((variant: Data) => ({
          ...variant,
          originalPrice: variant.originalPrice ?? variant.original_price ?? null,
          discountPercentage: variant.discountPercentage ?? variant.discount_percentage ?? null,
          stockQuantity: toNumber(variant.stockQuantity ?? variant.stock_quantity)
        }))
      : undefined
  };
};

const toMeal = (raw: Data): Data => ({
  ...toProduct(raw),
  category_id: raw.category_id ?? null,
  subcategory_id: raw.subcategory_id ?? null,
  isSpecial: true
});

export const getMenu = () =>
  readOr({ categories: [], specialCategories: [], hasDeals: false, welcome: null, announcement: null, settings: null }, "/api/menu", 30);

const getPlans = (): Promise<PricePlan[]> => readOr([], "/api/scheduled-pricing/active-all", 30);

/** Categories with their subcategories and products, priced the way they are sold now. */
export const getCategories = () => readCategories("/api/categories");
/** The same without the long texts and extra pictures: enough for cards and search, and much smaller. */
export const getCategoriesForCards = () => readCategories("/api/categories?for=cards");

/** Every product that has a discount now. */
export const getDeals = async (): Promise<Product[]> => {
  const [categories, deals] = await Promise.all([getCategoriesForCards(), readOr([], "/api/deals", 30)]);
  return pickDeals(allProducts(categories), deals);
};

const readCategories = async (path: string): Promise<Category[]> => {
  const [categories, plans] = await Promise.all([readOr([], path), getPlans()]);
  return categories.map((category: Data) => ({
    ...category,
    subcategories: (category.subcategories || []).map((sub: Data) => ({
      ...sub,
      products: (sub.products || []).map((product: Data) => toListed(toProduct(product), category.slug, sub.slug, plans))
    }))
  }));
};

export const getSpecialCategories = (): Promise<Data[]> => readOr([], "/api/special-categories");

/** Meal categories with their subcategories and meals. */
export const getSpecialCategoriesTree = async (): Promise<Category[]> => {
  const [categories, subcategories, products, plans] = await Promise.all([
    getSpecialCategories(),
    readOr([], "/api/special-subcategories"),
    readOr([], "/api/special-products"),
    getPlans()
  ]);
  const same = (a: Data, b: Data) => Number(a) === Number(b);
  return categories.map((category) => {
    const meals = products.filter((meal: Data) => same(meal.category_id, category.id));
    const list = (chosen: Data[], sub: string) => chosen.map((meal) => toListed(toMeal(meal), `special/${category.slug}`, sub, plans));
    return {
      ...category,
      isSpecial: true,
      subcategories: subcategories
        .filter((sub: Data) => same(sub.category_id, category.id))
        .map((sub: Data) => ({ ...sub, products: list(meals.filter((meal: Data) => same(meal.subcategory_id, sub.id)), sub.slug) })),
      category_products: list(meals.filter((meal: Data) => !meal.subcategory_id), "all")
    };
  });
};

const getProduct = async (path: string) => {
  try {
    return toProduct((await read(path, 30))?.data || null);
  } catch (error) {
    // "Not found" is an answer. Anything else is a failure the page must not mistake for "does not exist".
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
};

export const getProductBySlug = (slug: string) => getProduct(`/api/products/slug/${encodeURIComponent(slug)}`);
export const getProductById = async (id: number | string) =>
  id === "" || Number.isNaN(Number(id)) ? null : getProduct(`/api/products/${Number(id)}`);

/** The price plan that runs now for a product, a choice of a product, or a meal. */
export const getActiveSchedule = async (
  productId: number | string,
  variantId?: number | string | null,
  { isSpecial = false }: { isSpecial?: boolean } = {}
): Promise<Data> => findPlan(await getPlans(), productId, variantId, isSpecial);

/** After the server refused an order, prices and stock must be read again. */
export const forgetPrices = () => {
  forget("/api/products/");
  forget("/api/scheduled-pricing/");
  forget("/api/categories");
};
