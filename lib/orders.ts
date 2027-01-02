const LABELS: Record<string, string> = { out_for_delivery: "Out for Delivery", "out for delivery": "Out for Delivery" };

export const statusLabel = (value?: string | null) => {
  const text = String(value || "pending").trim().toLowerCase();
  return LABELS[text] ?? text.charAt(0).toUpperCase() + text.slice(1);
};

export const STATUS_STYLES: Record<string, string> = {
  Pending: "bg-amber-50 text-amber-800 border-amber-200",
  Confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  Preparing: "bg-purple-50 text-purple-700 border-purple-200",
  "Out for Delivery": "bg-indigo-50 text-indigo-700 border-indigo-200",
  Delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
  Shipped: "bg-sky-50 text-sky-800 border-sky-200"
};

export const paymentLabel = (method?: string | null) => {
  const text = String(method || "").toLowerCase();
  if (text === "worldline") return "Online payment (Worldline)";
  if (text === "cod") return "Cash on Delivery";
  return method || "Not set";
};

type OrderState = { status?: string | null; payments?: Array<{ method?: string | null; status?: string | null }> | null; payment_status?: string | null; payment_method?: string | null };
const lower = (value: unknown) => String(value || "").toLowerCase();

/** True when the order was cancelled because the card payment did not go through. */
export const isPaymentFailed = (order: OrderState) =>
  lower(order.status) === "cancelled" && ["failed", "expired"].includes(lower(order.payments?.[0]?.status ?? order.payment_status));

/** Where an order stands, for the pages around paying. */
export const orderOutcome = (order: OrderState): "done" | "cancelled" | "unpaid" => {
  const payment = order.payments?.[0];
  const status = lower(order.status);
  if (status === "cancelled" || status === "refunded") return "cancelled";
  if (status !== "pending" || lower(payment?.status ?? order.payment_status) === "paid") return "done";
  return lower(payment?.method ?? order.payment_method) === "cod" ? "done" : "unpaid";
};

/** The VAT inside an order, per rate, from the lowest rate up. */
export const vatOfItems = (items: Array<{ tax_percent?: number | string | null; vat_amount?: number | string | null }>) => {
  const cents = new Map<number, number>();
  for (const { tax_percent, vat_amount } of items) {
    const rate = Number(tax_percent ?? 0);
    cents.set(rate, (cents.get(rate) ?? 0) + Math.round(Number(vat_amount ?? 0) * 100));
  }
  return [...cents].filter(([, amount]) => amount > 0).sort(([a], [b]) => a - b).map(([rate, amount]) => ({ rate, amount: amount / 100 }));
};

export type OrderItem = { product_name: string; quantity: number; image_url?: string | null };
export type OrderInList = OrderState & {
  id: number;
  order_code?: string | null;
  order_number?: string | null;
  created_at?: string | null;
  total_amount?: number | string | null;
  items_count?: number | null;
  items?: OrderItem[];
};

export const orderNumber = (order: { id?: number; order_code?: string | null; order_number?: string | null }) =>
  order.order_code || order.order_number || order.id;

export const orderDate = (value?: string | null, withTime = false) =>
  value
    ? new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", ...(withTime && { hour: "2-digit", minute: "2-digit" }) })
    : "";

const STEPS = ["Pending", "Confirmed", "Preparing", "Out for Delivery", "Delivered"];

/** The way of an order and how far it is, or null when it stopped or still has to be paid. */
export const orderSteps = (order: OrderState, isPickup: boolean) => {
  if (orderOutcome(order) !== "done") return null;
  const now = statusLabel(order.status);
  const reached = STEPS.indexOf(now === "Shipped" ? "Out for Delivery" : now);
  if (reached < 0) return null;
  return STEPS.map((status, index) => ({ status, isReached: index <= reached, isNow: index === reached }))
    .filter(({ status, isNow }) => !isPickup || isNow || status !== "Out for Delivery")
    .map((step) => ({ ...step, label: step.status === "Pending" ? "Order placed" : isPickup && step.status === "Delivered" ? "Picked up" : step.status }));
};
