"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useCart } from "@/contexts/CartContext";
import ApiService from "@/lib/api";
import { fromOrderItem } from "@/lib/cart";

/** Puts everything from an old order in the cart again. */
export const useReorder = () => {
  const router = useRouter();
  const { addMany } = useCart();
  const [reordering, setReordering] = useState<number | null>(null);

  /** "known" are the items when the page already has them, which saves a request. */
  const reorder = async (id: number, known?: Parameters<typeof fromOrderItem>[0][]) => {
    setReordering(id);
    try {
      const items = known ?? (await ApiService.getOrderById(id))?.items ?? [];
      if (!items.length) return void toast.error("No items found for this order");
      const left = addMany(items.map(fromOrderItem));
      if (left.length) toast.info("Not everything could be added to your cart", { description: left.join(", ") });
      else toast.success("Items added to cart", { description: "Prices and stock are checked again in the cart." });
      router.push("/cart");
    } catch {
      toast.error("Failed to reorder items");
    } finally {
      setReordering(null);
    }
  };
  return { reorder, reordering };
};
