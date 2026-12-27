import { loadLogin } from "@/lib/login";

const ORDER_PASSES_KEY = "tulsi_order_passes";
const GUEST_PASS_KEY = "tulsi_guest_pass";
const ORDER_PASS_MS = 48 * 60 * 60 * 1000;

type OrderPasses = Record<string, { token: string; expiresAt: number }>;

const isBrowser = () => typeof window !== "undefined";

const readOrderPasses = (): OrderPasses => {
  try {
    const all: OrderPasses = JSON.parse(window.localStorage.getItem(ORDER_PASSES_KEY) || "{}");
    return Object.fromEntries(Object.entries(all).filter(([, pass]) => pass?.expiresAt > Date.now()));
  } catch {
    return {};
  }
};

/**
 * Remembers the pass that lets this browser open an order it just placed.
 * localStorage is used because a bank app can return the buyer in a new tab.
 */
export const saveOrderPass = (orderId: number | string, token?: string | null) => {
  if (!isBrowser() || !token) return;
  try {
    const passes = readOrderPasses();
    passes[String(orderId)] = { token, expiresAt: Date.now() + ORDER_PASS_MS };
    window.localStorage.setItem(ORDER_PASSES_KEY, JSON.stringify(passes));
  } catch {
    // Storage is blocked. A logged-in customer can still open the order.
  }
};

/** Remembers the pass a guest gets after entering the emailed code. */
export const saveGuestPass = (token?: string | null) => {
  if (!isBrowser() || !token) return;
  try {
    window.sessionStorage.setItem(GUEST_PASS_KEY, token);
  } catch {
    // Storage is blocked. The guest can still see the list, but not open an order.
  }
};

/** Login header for the current customer, or nothing for a guest. */
export const getAuthHeaders = async (): Promise<Record<string, string>> => {
  if (!isBrowser()) return {};
  const login = await loadLogin();
  const token = (await login?.auth.getSession())?.data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/** Login header plus the pass for one order. */
export const getOrderHeaders = async (orderId: number | string): Promise<Record<string, string>> => {
  const headers = await getAuthHeaders();
  if (!isBrowser()) return headers;
  let guestPass: string | null = null;
  try {
    guestPass = window.sessionStorage.getItem(GUEST_PASS_KEY);
  } catch {
    // Storage is blocked.
  }
  const pass = readOrderPasses()[String(orderId)]?.token || guestPass;
  return pass ? { ...headers, "X-Order-Token": pass } : headers;
};
