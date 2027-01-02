"use client";

import { Check, Plus } from "lucide-react";
import Link from "next/link";
import ProductImage from "@/components/common/ProductImage";
import { useCart } from "@/contexts/CartContext";
import { isSameLine, type NewItem } from "@/lib/cart";
import { isAvailable, mainVariant, type Product, productUrl } from "@/lib/catalog";
import { formatCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

/** Black or white, whichever can be read on this colour (WCAG: at least 4.5 to 1). */
const textOn = (background: string) => {
  const hex = background.match(/^#?([0-9a-f]{6})$/i)?.[1];
  if (!hex) return "text-white";
  const [r, g, b] = [0, 2, 4]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? "text-black" : "text-white";
};

export default function ProductCard({ product }: { product: Product }) {
  const { addToCart, cartItems } = useCart();
  const variant = mainVariant(product);
  const price = variant?.price ?? product.price;
  const originalPrice = Number(variant?.originalPrice ?? product.originalPrice);
  const discount = variant?.discountPercentage || product.discountPercentage;
  const hasDiscount = Boolean(discount?.trim()) && Number(discount?.replace(/[^0-9.]/g, "") || 1) > 0;
  const stock = variant ? variant.stockQuantity : product.stockQuantity;
  const inStock = isAvailable(product);
  const title = [product.name, product.weight?.trim()].filter(Boolean).join(" - ");
  const label = product.label_name;
  const labelColor = product.label_color || "#166534";

  const item: NewItem = {
    id: product.id,
    name: product.name,
    price,
    originalPrice: originalPrice > price ? originalPrice : undefined,
    imageUrl: product.imageUrl || "",
    weight: product.weight ?? "",
    inStock,
    stockQuantity: stock ?? null,
    category: product.category,
    subcategory: product.subcategory,
    slug: product.slug,
    variantId: variant ? Number(variant.id) : null,
    variantName: variant?.name ?? null,
    categoryId: product.category_id ?? null,
    isSpecial: Boolean(product.isSpecial),
    bulkOrderLimit: product.bulk_order_limit ?? null,
    preorderOnly: product.preorder_only ?? null,
    orderStartDate: product.order_start_date ?? null,
    orderEndDate: product.order_end_date ?? null,
    cutoffTime: product.cutoff_time ?? null,
    pickupTime: product.pickup_time ?? null,
    availableDays: product.available_days ?? null
  };
  const isInCart = cartItems.some((line) => isSameLine(line, item));
  const cartLabel = isInCart ? `${product.name} is in your cart` : inStock ? `Add ${product.name} to cart` : `${product.name} is out of stock`;

  return (
    <article className="group relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-colors hover:border-gray-400 focus-within:ring-2 focus-within:ring-green-700">
      <div className="relative aspect-square w-full shrink-0 overflow-hidden bg-white">
        <ProductImage src={product.imageUrl} alt="" sizes="(max-width: 767px) 50vw, 300px" className={inStock ? undefined : "opacity-50"} />
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1 text-[11px] font-semibold sm:left-3 sm:top-3 sm:text-xs">
          {hasDiscount && <span className="rounded-full bg-red-700 px-2.5 py-0.5 text-white">{discount}</span>}
          {product.isSpecial && <span className="rounded-full bg-gray-900 px-2.5 py-0.5 text-white">Meals</span>}
          {label && (
            <span className={`rounded-full px-2.5 py-0.5 ${textOn(labelColor)}`} style={{ backgroundColor: labelColor }}>{label}</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <h3 className="line-clamp-2 min-h-[2.5rem] break-words text-sm font-medium leading-5 text-gray-900">
          {/* The link covers the whole card. The cart button lies above it. */}
          <Link href={`${productUrl(product)}${product.shownVariantId ? `?variant=${product.shownVariantId}` : ""}`} className="outline-none after:absolute after:inset-0">
            {title}
          </Link>
        </h3>
        <div className="mt-auto flex items-end justify-between gap-2">
          <div className="min-w-0">
            {originalPrice > price && <s className="block text-xs text-gray-600">{formatCurrency(originalPrice)}</s>}
            <p className="text-base font-bold text-gray-900 sm:text-lg">{formatCurrency(price)}</p>
            {!inStock && <p className="text-xs font-medium text-red-700">Out of stock</p>}
          </div>
          <button
            type="button"
            onClick={() => addToCart(item)}
            disabled={isInCart || !inStock}
            aria-label={cartLabel}
            title={cartLabel}
            className={cn(
              "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors sm:h-10 sm:w-10",
              isInCart ? "bg-[#266000] text-white" : "bg-yellow-500 text-gray-900 hover:bg-yellow-600 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500"
            )}
          >
            {isInCart ? <Check size={18} aria-hidden /> : <Plus size={18} aria-hidden />}
          </button>
        </div>
      </div>
    </article>
  );
}
