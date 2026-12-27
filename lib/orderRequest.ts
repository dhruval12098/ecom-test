// One number per order attempt. If the same order is sent again (double click, lost connection,
// "back" from the payment page), the server recognises it and does not make a second order.
const KEY = "orderRequest";

export const getOrderRequestId = (order: unknown): string => {
  const body = JSON.stringify(order);
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (saved?.body === body && saved.id) return saved.id;
  } catch {
    // Start a new attempt below.
  }
  const id = crypto.randomUUID();
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ id, body }));
  } catch {
    // Without storage every click is a new attempt, as before.
  }
  return id;
};

export const clearOrderRequest = () => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was saved.
  }
};
