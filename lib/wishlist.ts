"use client";

import { useSyncExternalStore } from "react";
import type { Product } from "@/lib/catalog";

// Only the numbers of the products are kept, in this browser. The page reads name, price and stock fresh.
const KEY = "wishlist";
const NONE: string[] = [];
const listeners = new Set<() => void>();
let text: string | null = null;
let keys = NONE;

const read = () => {
  const saved = localStorage.getItem(KEY);
  if (saved !== text) {
    text = saved;
    try {
      const list = JSON.parse(saved || "[]");
      keys = Array.isArray(list) ? list.map(String) : NONE;
    } catch {
      keys = NONE;
    }
  }
  return keys;
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

export const wishKey = ({ id, isSpecial }: Pick<Product, "id" | "isSpecial">) => `${isSpecial ? "meal" : "product"}:${id}`;

/** The saved products, newest first, and a switch that tells whether the product is saved now. */
export const useWishlist = () => {
  const saved = useSyncExternalStore(subscribe, read, () => NONE);
  const toggle = (key: string) => {
    const isSaved = read().includes(key);
    localStorage.setItem(KEY, JSON.stringify(isSaved ? keys.filter((item) => item !== key) : [key, ...keys]));
    listeners.forEach((listener) => listener());
    return !isSaved;
  };
  return { saved, toggle };
};
