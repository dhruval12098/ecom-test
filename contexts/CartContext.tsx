"use client";

import { createContext, startTransition, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { addLine, addLines, type CartItem, isSameLine, mostOf, type NewItem, readCart } from "@/lib/cart";

type Line = Pick<CartItem, "id" | "variantId" | "isSpecial">;

interface CartContextType {
  cartItems: CartItem[];
  /** False until the saved cart is read. Until then an empty cart says nothing. */
  isLoaded: boolean;
  addToCart: (item: NewItem, quantity?: number) => void;
  /** Adds a whole order at once, without messages. Gives back the names of what did not fit. */
  addMany: (lines: CartItem[]) => string[];
  removeFromCart: (line: Line) => void;
  /** "most" is what the shop has now. */
  updateQuantity: (line: Line, quantity: number, most?: number | null) => void;
  clearCart: () => void;
  getTotalItems: () => number;
}

const KEY = "cart";
const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  // null until the saved cart is read, so an empty cart is never saved over it.
  const [saved, setSaved] = useState<CartItem[] | null>(null);
  // Always the newest cart, also for two changes right after each other.
  const current = useRef<CartItem[]>([]);
  const cartItems = saved ?? [];

  const show = useCallback((items: CartItem[]) => {
    current.current = items;
    setSaved(items);
  }, []);
  const change = useCallback((items: CartItem[]) => {
    show(items);
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      // Storage is full or blocked. The cart still works until the page is closed.
    }
  }, [show]);

  useEffect(() => {
    const load = () => {
      try {
        show(readCart(localStorage.getItem(KEY)));
      } catch {
        show([]);
      }
    };
    // Not urgent: the rest of the page becomes clickable first.
    startTransition(load);
    // Another tab changed the cart.
    const onStorage = (event: StorageEvent) => event.key === KEY && load();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [show]);

  const addToCart = (item: NewItem, quantity = 1) => {
    const { items, notice } = addLine(current.current, item, quantity);
    change(items);
    toast[notice.kind](notice.title, {
      id: `cart-${item.id}`,
      description: notice.description,
      action: notice.toCart ? { label: "View Cart", onClick: () => router.push("/cart") } : undefined
    });
  };

  const addMany = useCallback((lines: CartItem[]) => {
    const { items, left } = addLines(current.current, lines);
    change(items);
    return left;
  }, [change]);

  const removeFromCart = (wanted: Line) => {
    const item = current.current.find((line) => isSameLine(line, wanted));
    if (!item) return;
    change(current.current.filter((line) => line !== item));
    toast.info(`${item.name} removed from cart`);
  };

  const updateQuantity = (wanted: Line, quantity: number, stock?: number | null) => {
    if (quantity < 1) return removeFromCart(wanted);
    const item = current.current.find((line) => isSameLine(line, wanted));
    if (!item) return;
    const { most, reason } = mostOf({ bulkOrderLimit: item.bulkOrderLimit, stockQuantity: stock });
    const next = Math.max(1, Math.min(quantity, most));
    change(current.current.map((line) => (line === item ? { ...line, quantity: next } : line)));
    const id = `cart-${item.id}`;
    if (next < quantity) toast.info("Maximum reached", { id, description: reason });
    else toast.success(`${item.name} quantity updated to ${next}`, { id });
  };

  const clearCart = useCallback(() => change([]), [change]);

  const getTotalItems = () => cartItems.reduce((total, item) => total + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{ cartItems, isLoaded: saved !== null, addToCart, addMany, removeFromCart, updateQuantity, clearCart, getTotalItems }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart needs a CartProvider around it");
  return context;
}
