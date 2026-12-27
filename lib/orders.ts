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
