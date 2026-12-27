import { getOrderHeaders, saveOrderPass } from "@/lib/apiAuth";
import type { Quote, QuoteRequest } from "@/lib/quote";
import { type Data, send } from "./client";

/** What this cart costs now, and what would stop the order. */
export const getQuote = async (request: QuoteRequest): Promise<Quote> => (await send("POST", "/api/orders/quote", request, {})).data;

export const createOrder = async (order: object): Promise<Data> => {
  const { data } = await send("POST", "/api/orders", order);
  saveOrderPass(data?.order?.id, data?.access_token);
  return data;
};

type Contact = { email?: string | null; phone?: string | null; customerId?: number | string | null };
export const getOrdersByContact = async ({ customerId, email, phone }: Contact): Promise<Data[]> => {
  const [key, value] = [["customerId", customerId], ["email", email], ["phone", phone]].find(([, given]) => given) || [];
  return key ? (await send("GET", `/api/orders?${key}=${encodeURIComponent(String(value))}`)).data || [] : [];
};

export const getOrderById = async (id: number | string) =>
  (await send("GET", `/api/orders/${id}`, undefined, await getOrderHeaders(id))).data ?? null;

export const createWorldlineCheckout = async (checkout: { order: { id: number | string } }) =>
  (await send("POST", "/api/worldline/hosted-checkout", checkout, await getOrderHeaders(checkout.order.id))).data ?? null;
export const getWorldlineCheckoutStatus = async (orderId: number | string) =>
  send("GET", `/api/worldline/checkout-status?orderId=${encodeURIComponent(orderId)}`, undefined, await getOrderHeaders(orderId));

export const submitProductReview = async (review: { order_id: number | string; [field: string]: unknown }) =>
  (await send("POST", "/api/product-reviews", review, await getOrderHeaders(review.order_id))).data ?? null;
