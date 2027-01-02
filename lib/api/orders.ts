import { getAuthHeaders, getOrderHeaders, saveOrderPass } from "@/lib/apiAuth";
import type { Quote, QuoteRequest } from "@/lib/quote";
import { ApiError, type Data, forgetOwn, readAnswer, readOwn, send } from "./client";

/** What this cart costs now, and what would stop the order. */
export const getQuote = async (request: QuoteRequest): Promise<Quote> => (await send("POST", "/api/orders/quote", request, {})).data;

export const createOrder = async (order: object): Promise<Data> => {
  const { data } = await send("POST", "/api/orders", order).catch(async (problem) => {
    // The owner can try out the closed shop with a private link.
    if (!(problem instanceof ApiError) || problem.code !== "closed") throw problem;
    return readAnswer(await fetch("/api/preview/order", { method: "POST", headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) }, body: JSON.stringify(order) }));
  }).finally(forgetOwn);
  saveOrderPass(data?.order?.id, data?.access_token);
  return data;
};

/** The orders of the logged-in customer, newest first. The backend knows from the login whose they are. */
export const getMyOrders = async (authUserId: string): Promise<Data[]> =>
  readOwn(`orders-${authUserId}`, async () => (await send("GET", "/api/orders")).data || []);

export const getOrderById = async (id: number | string) =>
  (await send("GET", `/api/orders/${id}`, undefined, await getOrderHeaders(id))).data ?? null;

export const createWorldlineCheckout = async (checkout: { order: { id: number | string } }) =>
  (await send("POST", "/api/worldline/hosted-checkout", checkout, await getOrderHeaders(checkout.order.id)).finally(forgetOwn)).data ?? null;
export const getWorldlineCheckoutStatus = async (orderId: number | string) =>
  send("GET", `/api/worldline/checkout-status?orderId=${encodeURIComponent(orderId)}`, undefined, await getOrderHeaders(orderId)).finally(forgetOwn);

export const submitProductReview = async (review: { order_id: number | string; [field: string]: unknown }) =>
  (await send("POST", "/api/product-reviews", review, await getOrderHeaders(review.order_id))).data ?? null;
