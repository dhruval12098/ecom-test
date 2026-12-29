"use client";

import { CreditCard, Heart, type LucideIcon, RotateCcw, Star, Store, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { card, mainButton, plainButton, textLink } from "@/components/ui/styles";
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

type Fact = { icon: LucideIcon; title: string; text: string; href?: string; link?: string };
const PAYMENT: Fact = { icon: CreditCard, title: "Secure payment", text: "Bancontact, Visa, Mastercard or cash on delivery." };
const FACTS: Fact[] = [
  { icon: Truck, title: "Delivery across Belgium", text: "Your cart shows the cost for your postal code.", href: "/shipping-delivery-policy", link: "Delivery information" },
  PAYMENT,
  { icon: RotateCcw, title: "Something wrong with your order?", text: "Read how returns work.", href: "/returns", link: "Returns" }
];
const MEAL_FACTS: Fact[] = [{ icon: Store, title: "Pickup only", text: "You collect meals yourself. Order them apart from groceries." }, PAYMENT];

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
    <div className="mx-auto max-w-7xl px-4 py-6 md:py-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <ProductGallery images={[...new Set(gallery)]} name={product.name} />
        </div>

        <div className="min-w-0 space-y-5">
          {product.isSpecial && <MealWindowCard meal={product} />}

          <div>
            {plan?.schedule_type && <p className="mb-2 text-sm font-semibold capitalize text-[#266000]">{plan.schedule_type.replace(/_/g, " ")}</p>}
            <div className="flex items-start justify-between gap-4">
              <h1 className="min-w-0 break-words text-2xl font-bold leading-tight text-gray-900 md:text-3xl">{product.name}</h1>
              <button
                type="button"
                onClick={changeWish}
                aria-pressed={isWished}
                aria-label={isWished ? "Remove from wishlist" : "Save to wishlist"}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gray-300 bg-white transition-colors hover:border-gray-900"
              >
                <Heart size={20} aria-hidden className={isWished ? "fill-red-600 text-red-600" : "text-gray-900"} />
              </button>
            </div>
            {!product.variants.length && product.weight?.trim() && <p className="mt-1 text-sm text-gray-600">{product.weight}</p>}
            {reviews.count > 0 && (
              <p className="mt-2 flex items-center gap-2 text-sm text-gray-600">
                <Star size={16} aria-hidden className="fill-yellow-400 text-yellow-400" />
                {Number(reviews.avg_rating).toFixed(1)} ({reviews.count} {reviews.count === 1 ? "review" : "reviews"})
              </p>
            )}
          </div>

          <div>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-3xl font-bold text-gray-900">{formatCurrency(price)}</span>
              {normal !== undefined && <s className="text-lg text-gray-600">{formatCurrency(normal)}</s>}
              {badge && <span className="rounded-full bg-red-700 px-2.5 py-0.5 text-xs font-semibold text-white">{badge}</span>}
            </p>
            <p className="mt-1 text-xs text-gray-600">Prices incl. VAT plus shipping cost</p>
            <p className={`mt-3 flex items-center gap-2 text-sm font-semibold ${isInStock ? "text-[#266000]" : "text-red-700"}`}>
              <span aria-hidden className={`h-2 w-2 rounded-full ${isInStock ? "bg-[#266000]" : "bg-red-700"}`} />
              {isInStock ? "Available in stock" : "Out of stock"}
            </p>
          </div>

          {product.variants.length > 0 && (
            <div role="group" aria-label="Choose Variant">
              <p className="mb-2 text-sm font-semibold text-gray-900">Choose Variant</p>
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
                    className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                      id === variantId ? "border-[#266000] bg-[#266000]/5 text-[#266000] ring-1 ring-[#266000]" : "border-gray-300 bg-white text-gray-900 hover:border-gray-900"
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <QuantityPicker key={round} quantity={quantity} onChange={setQuantity} most={most} reason={reason} limit={limit} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button type="button" onClick={add} disabled={!canOrder} className={`${mainButton} py-3.5`}>Add to cart</button>
            <button type="button" onClick={buyNow} disabled={!canOrder} className={`${plainButton} py-3.5`}>Buy Now</button>
          </div>

          <ul className={`${card} divide-y divide-gray-200 px-4`}>
            {(product.isSpecial ? MEAL_FACTS : FACTS).map(({ icon: Icon, title, text, href, link }) => (
              <li key={title} className="flex items-start gap-3 py-3.5 text-sm">
                <Icon size={20} aria-hidden className="mt-0.5 shrink-0 text-[#266000]" />
                <div>
                  <p className="font-semibold text-gray-900">{title}</p>
                  <p className="text-gray-600">
                    {text}
                    {href && <> <Link href={href} className={textLink}>{link}</Link></>}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {product.description?.trim() && (
            <section>
              <h2 className="mb-2 text-lg font-bold text-gray-900">About this product</h2>
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-gray-700">{product.description}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
