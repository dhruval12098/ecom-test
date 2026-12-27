"use client";

import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import ProductImage from "@/components/common/ProductImage";
import { useCart } from "@/contexts/CartContext";
import { isSameLine, type NewItem } from "@/lib/cart";
import { mainVariant, type Product, productUrl } from "@/lib/catalog";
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

export default function ProductCard({ product, size = "default" }: { product: Product; size?: "default" | "compact" }) {
  const { addToCart, cartItems } = useCart();
  const variant = mainVariant(product);
  const price = variant?.price ?? product.price;
  const originalPrice = Number(variant?.originalPrice ?? product.originalPrice);
  const discount = variant?.discountPercentage || product.discountPercentage;
  const hasDiscount = Boolean(discount?.trim()) && Number(discount?.replace(/[^0-9.]/g, "") || 1) > 0;
  const stock = variant ? variant.stockQuantity : product.stockQuantity;
  const inStock = variant ? (stock ?? 1) > 0 : product.inStock;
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
    <article
      className={cn(
        "border border-gray-300 rounded-xl sm:rounded-2xl shadow-lg overflow-hidden relative flex flex-col hover:shadow-xl transition-shadow duration-300 bg-[#F3FFF5] w-full min-w-0 h-[212px] focus-within:ring-2 focus-within:ring-green-700",
        size === "compact" ? "sm:h-60 md:h-64 lg:h-[322px]" : "sm:h-52 md:h-56 lg:h-[295px]"
      )}
    >
      {hasDiscount && (
        <div
          className="absolute top-0 left-0 z-10 bg-red-600 text-white text-[11px] sm:text-sm px-3 sm:px-4 py-0.5 sm:py-1 rounded-tl-xl rounded-br-lg"
        >
          {discount}
        </div>
      )}
      {product.isSpecial && (
        <div
          className={cn(
            "absolute left-0 z-10 bg-black/85 text-white text-[10px] sm:text-xs font-semibold px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-br-lg",
            hasDiscount ? "top-7 sm:top-9" : "top-0"
          )}
        >
          Meals
        </div>
      )}

      <div className={cn("relative w-full shrink-0 h-[110px]", size === "compact" ? "sm:h-[58%]" : "sm:h-[62%]")}>
        <ProductImage src={product.imageUrl} alt="" sizes="(max-width: 767px) 50vw, 300px" />
      </div>

      <div className="px-1.5 sm:px-3 pt-1.5 pb-2 sm:pt-2.5 sm:pb-3 flex flex-col justify-between gap-0.5 min-h-0 flex-1">
        <div className="min-h-0 sm:min-h-[2.5rem]">
          {label && (
            <span
              className={`mb-1 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] sm:text-xs font-semibold ${textOn(labelColor)}`}
              style={{ backgroundColor: labelColor }}
            >
              {label}
            </span>
          )}
          <h3
            className={cn(
              "font-semibold text-black leading-snug line-clamp-2 break-words min-h-[2.25rem]",
              size === "compact" ? "text-[11px] sm:text-sm md:text-base" : "text-[11px] sm:text-xs md:text-sm"
            )}
          >
            {/* The link covers the whole card. The cart button lies above it. */}
            <Link href={productUrl(product)} className="outline-none after:absolute after:inset-0">
              {title}
            </Link>
          </h3>
        </div>
        <div className="h-px w-full bg-gray-200" />
        <div className="flex items-center justify-between gap-2 mt-auto pt-0.5 px-2 pb-0.5 sm:px-0 sm:pb-0">
          <div className="flex flex-col">
            {originalPrice > price && (
              <p className="text-[10px] sm:text-xs text-gray-600 line-through">{formatCurrency(originalPrice)}</p>
            )}
            <p className="text-[13px] sm:text-lg md:text-xl font-medium text-black">{formatCurrency(price)}</p>
          </div>
          <button
            type="button"
            onClick={() => addToCart(item)}
            disabled={isInCart || !inStock}
            aria-label={cartLabel}
            title={cartLabel}
            className={cn(
              "relative z-10 rounded-lg w-7 h-7 sm:w-8 sm:h-8 shrink-0 transition-all duration-200 flex items-center justify-center",
              isInCart
                ? "bg-green-800 text-white scale-105"
                : "bg-white border border-gray-300 hover:bg-gray-100 hover:shadow-md cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            )}
          >
            <ShoppingCart size={size === "compact" ? 16 : 13} aria-hidden />
          </button>
        </div>
      </div>
    </article>
  );
}
