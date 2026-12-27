export interface CartItem {
  id: number;
  name: string;
  price: number;
  originalPrice?: number | null;
  imageUrl: string;
  quantity: number;
  weight?: string | null;
  inStock: boolean;
  stockQuantity?: number | null;
  variantId?: number | null;
  variantName?: string | null;
  category?: string;
  subcategory?: string;
  slug?: string;
  shippingMethod?: string;
  shipping_method?: string;
  categoryId?: number | null;
  isSpecial?: boolean;
  bulkOrderLimit?: number | null;
  preorderOnly?: boolean | null;
  orderStartDate?: string | null;
  orderEndDate?: string | null;
  cutoffTime?: string | null;
  pickupTime?: string | null;
  availableDays?: string[] | null;
}

export type NewItem = Omit<CartItem, "quantity">;
export type Notice = { kind: "success" | "info" | "error"; title: string; description?: string; toCart?: boolean };

/** A product and a meal can have the same number, so the kind counts too. */
export const isSameLine = (a: Pick<CartItem, "id" | "variantId" | "isSpecial">, b: Pick<CartItem, "id" | "variantId" | "isSpecial">) =>
  a.id === b.id && (a.variantId ?? null) === (b.variantId ?? null) && Boolean(a.isSpecial) === Boolean(b.isSpecial);

/** The most one customer can take: the stock, or the order limit when that is lower. */
export const mostOf = (item: Pick<CartItem, "stockQuantity" | "bulkOrderLimit">): { most: number; reason: string } => {
  const limit = Number(item.bulkOrderLimit) > 0 ? Number(item.bulkOrderLimit) : Infinity;
  const stock = item.stockQuantity == null ? Infinity : Math.max(0, Number(item.stockQuantity));
  return stock <= limit
    ? { most: stock, reason: `Only ${stock} available for this item.` }
    : { most: limit, reason: `You can only order up to ${limit} for this item.` };
};

/** The cart after adding, and what to tell the customer. */
export const addLine = (items: CartItem[], item: NewItem, quantity = 1): { items: CartItem[]; notice: Notice } => {
  if (items.some((line) => Boolean(line.isSpecial) !== Boolean(item.isSpecial))) {
    return {
      items,
      notice: {
        kind: "error",
        title: "Meals must be ordered separately",
        description: "Meals are pickup-only and can’t be combined with delivery items. Please clear the cart or checkout first.",
        toCart: true
      }
    };
  }
  const line = items.find((known) => isSameLine(known, item));
  const { most, reason } = mostOf(item);
  if (!item.inStock || most < 1) return { items, notice: { kind: "error", title: `${item.name} is out of stock` } };
  const before = line?.quantity ?? 0;
  const total = Math.min(before + quantity, most);
  if (total <= before) return { items, notice: { kind: "info", title: "Maximum reached", description: reason, toCart: true } };

  const next = { ...line, ...item, quantity: total };
  const isCut = total < before + quantity;
  return {
    items: line ? items.map((known) => (known === line ? next : known)) : [...items, next],
    notice: {
      kind: "success",
      title: line ? `${item.name} quantity increased to ${total}` : `${item.name} added to cart`,
      description: isCut ? reason : undefined,
      toCart: !line
    }
  };
};

/** Adds several lines without a message for each. "left" names what could not be added, or not all of it. */
export const addLines = (items: CartItem[], lines: CartItem[]) => {
  const left: string[] = [];
  let next = items;
  for (const { quantity, ...item } of lines) {
    const before = next.find((line) => isSameLine(line, item))?.quantity ?? 0;
    next = addLine(next, item, quantity).items;
    const after = next.find((line) => isSameLine(line, item))?.quantity ?? 0;
    if (after - before < quantity) left.push(item.name);
  }
  return { items: next, left };
};

type OrderItem = {
  product_id: number | string;
  variant_id?: number | string | null;
  product_type?: string | null;
  product_name?: string | null;
  variant_name?: string | null;
  unit_price?: number | string | null;
  quantity?: number | string | null;
};

/** A line of an earlier order as a cart line. The price is only a first guess: the cart always asks for today's price. */
export const fromOrderItem = (item: OrderItem): CartItem => ({
  id: Number(item.product_id),
  name: item.product_name || "Product",
  price: Number(item.unit_price) || 0,
  imageUrl: "",
  weight: item.variant_name || "",
  inStock: true,
  variantId: item.variant_id ? Number(item.variant_id) : null,
  variantName: item.variant_name || null,
  isSpecial: item.product_type === "special" || undefined,
  quantity: Math.max(1, Math.floor(Number(item.quantity)) || 1)
});

/** The page of a cart line, or null for a line that came from an old order. */
export const lineUrl = (item: CartItem) => {
  if (!item.category || !item.subcategory) return null;
  const category = item.isSpecial && !item.category.startsWith("special/") ? `special/${item.category}` : item.category;
  return `/${category}/${item.subcategory}/${item.slug ?? item.id}`;
};

/** Reads a saved cart. Anything unreadable is left out, so an old or broken cart can never stop the shop. */
export const readCart = (saved: string | null): CartItem[] => {
  try {
    const items = JSON.parse(saved || "[]");
    if (!Array.isArray(items)) return [];
    return items
      .filter((item) => item && Number.isFinite(Number(item.id)))
      .map((item) => ({
        ...item,
        id: Number(item.id),
        price: Number(item.price) || 0,
        originalPrice: Number(item.originalPrice) || undefined,
        quantity: Math.max(1, Math.floor(Number(item.quantity)) || 1),
        inStock: item.inStock !== false,
        imageUrl: item.imageUrl || ""
      }));
  } catch {
    return [];
  }
};
