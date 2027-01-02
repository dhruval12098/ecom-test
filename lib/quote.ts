"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ApiService from "@/lib/api";
import type { CartItem } from "@/lib/cart";

export interface QuoteItem {
  product_id: number;
  variant_id: number | null;
  product_type: "normal" | "special";
  name: string | null;
  variant_name: string | null;
  image_url: string | null;
  quantity: number;
  /** The most that can be ordered now, or null without a limit. */
  most: number | null;
  available: boolean;
  problem: string | null;
  tax_rate: number | null;
  unit_price: number;
  normal_price: number | null;
  total_price: number;
}

/** What the server says this cart costs. The browser never adds up prices itself. */
export interface Quote {
  is_pickup: boolean;
  is_mixed: boolean;
  items: QuoteItem[];
  coupon: { code: string } | null;
  /** What the code does not work on, in words. */
  coupon_note: string | null;
  delivery: {
    allowed: boolean;
    free_from: number | null;
    missing_for_free: number | null;
    minimum: number | null;
    missing_for_minimum: number | null;
    not_counted: string[];
  } | null;
  taxes: Array<{ rate: number; amount: number }>;
  problems: Array<{ code: string; message: string }>;
  totals: { subtotal: number; shipping_fee: number; tax_amount: number; discount_amount: number; total_amount: number };
}

export interface QuoteRequest {
  items: Array<{ product_id: number; variant_id: number | null; product_type: "normal" | "special"; quantity: number }>;
  coupon_code?: string | null;
  /** For a code that belongs to one person or to a first order. */
  customer_email?: string | null;
  address?: { address_country?: string; address_city?: string; address_postal_code?: string } | null;
}

export const toQuoteItems = (items: CartItem[]): QuoteRequest["items"] =>
  items.map((item) => ({
    product_id: item.id,
    variant_id: item.variantId || null,
    product_type: item.isSpecial ? "special" : "normal",
    quantity: item.quantity
  }));

/** Cart lines the way the shop sells them now. Before the answer is there, the saved line is shown. */
export const withQuote = (items: CartItem[], quote: Quote | null) =>
  items.map((line) => {
    const now = quote?.items.find(
      (item) =>
        item.product_id === line.id &&
        (item.variant_id ?? null) === (line.variantId || null) &&
        (item.product_type === "special") === Boolean(line.isSpecial)
    );
    return {
      line,
      name: now?.name || line.name,
      choice: line.variantName || now?.variant_name || line.weight || null,
      imageUrl: now?.image_url || line.imageUrl || null,
      price: now?.available ? now.unit_price : line.price,
      oldPrice: now?.available ? now.normal_price : (line.originalPrice ?? 0) > line.price ? line.originalPrice! : null,
      taxRate: now?.tax_rate ?? null,
      most: now?.most ?? null,
      available: now?.available ?? line.inStock,
      problem: now?.problem ?? null
    };
  });
export type ShownLine = ReturnType<typeof withQuote>[number];

/** The first thing that stops the order. Sold-out lines do not: they are left out of the order. */
export const blockerOf = (quote: Quote): { code: string; message: string } | null => {
  if (!quote.items.some((item) => item.available)) {
    return { code: "empty", message: "Remove out-of-stock products or add available products to continue." };
  }
  const leftOut = new Set(quote.items.filter((item) => !item.available).map((item) => item.problem));
  return quote.problems.find((problem) => !leftOut.has(problem.message)) ?? null;
};

/** Keeps the price overview of this cart up to date. */
export const useQuote = (request: QuoteRequest, wait = 200) => {
  const key = request.items.length ? JSON.stringify(request) : "";
  const [answer, setAnswer] = useState<{ key: string; quote: Quote } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const newest = useRef(0);

  /** Asks now instead of in a moment. Throws when the shop gives no answer. */
  const ask = useCallback(async (): Promise<Quote> => {
    const turn = ++newest.current;
    try {
      const quote = await ApiService.getQuote(JSON.parse(key));
      // An older question can be answered later than a newer one.
      if (turn === newest.current) {
        setAnswer({ key, quote });
        setFailed(null);
      }
      return quote;
    } catch (error) {
      if (turn === newest.current) setFailed(key);
      throw error;
    }
  }, [key]);

  useEffect(() => {
    if (!key) return;
    const timer = setTimeout(() => void ask().catch(() => {}), wait);
    return () => clearTimeout(timer);
  }, [key, ask, wait]);

  return useMemo(() => {
    const quote = key ? answer?.quote ?? null : null;
    return { quote, ask, isCurrent: Boolean(quote) && answer?.key === key, hasFailed: failed === key && Boolean(key) };
  }, [answer, ask, failed, key]);
};
