"use client";

import { Heart, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useCart } from "@/contexts/CartContext";
import ApiService from "@/lib/api";
import { mostOf, type NewItem } from "@/lib/cart";
import { mainVariant, type PricePlan, type Product } from "@/lib/catalog";
import { formatCurrency } from "@/lib/currency";
import { mealWindow } from "@/lib/meal-window";
import { useNow } from "@/lib/useNow";
import { useWishlist, wishKey } from "@/lib/wishlist";
import MealWindowCard from "./MealWindowCard";
import ProductGallery from "./ProductGallery";
import QuantityPicker from "./QuantityPicker";

type Props = { product: Product; reviews: { count: number; avg_rating: number }; initialPlan: PricePlan | null };
const mainButton = "w-full py-3 px-6 rounded-lg font-bold text-base transition-colors disabled:opacity-60 disabled:cursor-not-allowed";

/** What the customer pays, and the normal price when that is higher. */
const pricesOf = (product: Product, variant: Product["variants"][number] | null, plan: PricePlan | null) => {
  const base = Number(variant?.price ?? product.price);
  const discount = variant?.discountPercentage || product.discountPercentage || "";
  const percent = Number(discount.replace(/[^0-9.]/g, "")) || 0;
  const price = Number(plan?.scheduled_price ?? base);
  const normal = Number(plan?.normal_price ?? variant?.originalPrice ?? (percent ? base + (base * percent) / 100 : product.originalPrice ?? base));
  const badge = Number(plan?.discount_percent) ? `${Number(plan?.discount_percent).toFixed(0)}%` : discount;
  return { price, normal: normal > price ? normal : undefined, badge };
};

export default function ProductDetailsClient({ product, reviews, initialPlan }: Props) {
  const router = useRouter();
  const { addToCart } = useCart();
  const { saved, toggle } = useWishlist();
  const first = mainVariant(product);
  const [variantId, setVariantId] = useState(first?.id ?? null);
  const [plan, setPlan] = useState(initialPlan);
  const [quantity, setQuantity] = useState(1);
  // Starts the picker again after adding.
  const [round, setRound] = useState(0);
  const now = useNow(15_000);

  useEffect(() => {
    // A link such as ?variant=12 opens that choice. Read here, so the page itself can be made in advance.
    const wanted = Number(new URLSearchParams(window.location.search).get("variant"));
    const found = product.variants.find(({ id }) => id === wanted);
    const timer = setTimeout(() => found && setVariantId(found.id));
    return () => clearTimeout(timer);
  }, [product]);

  useEffect(() => {
    let isWanted = true;
    ApiService.getActiveSchedule(product.id, variantId, { isSpecial: Boolean(product.isSpecial) }).then(
      (found) => isWanted && setPlan(found),
      () => {} // The price from the page stays; the order is checked by the server anyway.
    );
    return () => {
      isWanted = false;
    };
  }, [product, variantId]);

  const variant = product.variants.find(({ id }) => id === variantId) ?? null;
  const stock = variant ? variant.stockQuantity : product.stockQuantity;
  const isInStock = variant ? (stock ?? 1) > 0 : product.inStock;
  const { price, normal, badge } = pricesOf(product, variant, plan);
  const limit = Number(product.bulk_order_limit) > 0 ? Number(product.bulk_order_limit) : null;
  const { most, reason } = mostOf({ stockQuantity: stock, bulkOrderLimit: limit });
  const isOpen = !product.isSpecial || !now || mealWindow(product, now).state === "open";
  const canOrder = isInStock && isOpen && quantity > 0;

  const item: NewItem = {
    id: product.id,
    name: product.name,
    price,
    originalPrice: normal,
    imageUrl: product.imageUrl || "",
    weight: product.weight,
    inStock: isInStock,
    stockQuantity: stock ?? null,
    variantId: variant?.id ?? null,
    variantName: variant?.name ?? null,
    category: product.category,
    subcategory: product.subcategory,
    slug: product.slug,
    categoryId: product.category_id ?? null,
    isSpecial: Boolean(product.isSpecial),
    bulkOrderLimit: limit,
    preorderOnly: product.preorder_only ?? null,
    orderStartDate: product.order_start_date ?? null,
    orderEndDate: product.order_end_date ?? null,
    cutoffTime: product.cutoff_time ?? null,
    pickupTime: product.pickup_time ?? null,
    availableDays: product.available_days ?? null
  };

  const add = () => {
    addToCart(item, quantity);
    setQuantity(1);
    setRound(round + 1);
  };
  const buyNow = () => {
    try {
      sessionStorage.setItem("buyNowItem", JSON.stringify({ ...item, quantity }));
    } catch {
      return void toast.error("Your browser blocks this. Please use “Add to cart”.");
    }
    router.push("/checkout?mode=buynow");
  };
  const wish = wishKey(product);
  const isWished = saved.includes(wish);
  const changeWish = () => {
    if (toggle(wish)) toast.success(`${product.name} saved to your wishlist`, { action: { label: "View", onClick: () => router.push("/wishlist") } });
    else toast.info(`${product.name} removed from your wishlist`);
  };

  const gallery = (product.imageGallery?.length ? product.imageGallery : [product.imageUrl]).filter((image): image is string => Boolean(image));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="border border-gray-200 rounded-3xl shadow-lg p-2 bg-white grid grid-cols-1 lg:grid-cols-2 gap-8">
        <ProductGallery images={[...new Set(gallery)]} name={product.name} isInStock={isInStock} />
        <div className="space-y-4 min-w-0">
          {product.isSpecial && <MealWindowCard meal={product} />}

          {(badge || plan?.schedule_type) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {badge && <span className="bg-yellow-500 text-gray-900 px-3 py-1 font-bold rounded-tl-lg rounded-br-lg">{badge}</span>}
              {plan?.schedule_type && <span className="bg-black text-white px-3 py-1 font-semibold rounded-full capitalize">{plan.schedule_type.replace(/_/g, " ")}</span>}
            </div>
          )}

          <div className="flex items-start justify-between gap-4">
            <h1 className="text-2xl font-bold text-gray-900 leading-tight break-words min-w-0">{product.name}</h1>
            <button
              type="button"
              onClick={changeWish}
              aria-pressed={isWished}
              aria-label={isWished ? "Remove from wishlist" : "Save to wishlist"}
              className="p-2 rounded-full shadow-lg hover:shadow-xl border border-gray-100 bg-white transition-shadow"
            >
              <Heart size={20} aria-hidden className={`text-red-500 ${isWished ? "fill-red-500" : ""}`} />
            </button>
          </div>

          <div className="flex items-center gap-2 text-gray-600 text-sm">
            <span className="flex" aria-hidden>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star key={star} size={16} className={star <= Math.round(reviews.avg_rating) ? "fill-yellow-400 text-yellow-400" : "fill-gray-300 text-gray-300"} />
              ))}
            </span>
            {Number(reviews.avg_rating || 0).toFixed(1)} ({reviews.count} Reviews)
          </div>

          <p className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-gray-900">{formatCurrency(price)}</span>
            {normal !== undefined && <s className="text-lg text-gray-600">{formatCurrency(normal)}</s>}
          </p>

          {product.variants.length > 0 && (
            <div role="group" aria-label="Choose Variant">
              <p className="font-semibold text-gray-900 mb-2 text-sm">Choose Variant</p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map(({ id, name }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={id === variantId}
                    onClick={() => {
                      setVariantId(id);
                      setQuantity(1);
                    }}
                    className={`px-3 py-2 rounded-lg border text-sm ${id === variantId ? "border-black bg-black text-white" : "border-gray-400 bg-white text-gray-700"}`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="text-gray-600 text-xs">Prices incl. VAT plus shipping cost</p>
          {product.description?.trim() && <p className="border-y border-gray-200 py-3 text-gray-600 text-sm leading-relaxed whitespace-pre-line break-words">{product.description}</p>}

          <QuantityPicker key={round} quantity={quantity} onChange={setQuantity} most={most} reason={reason} limit={limit} />
          <div className="space-y-2 pt-2">
            <button type="button" onClick={add} disabled={!canOrder} className={`${mainButton} bg-yellow-500 hover:bg-yellow-600 text-gray-900 shadow-md`}>Add to cart</button>
            <button type="button" onClick={buyNow} disabled={!canOrder} className={`${mainButton} bg-black hover:bg-gray-800 text-white`}>Buy Now</button>
          </div>
        </div>
      </div>
    </div>
  );
}
