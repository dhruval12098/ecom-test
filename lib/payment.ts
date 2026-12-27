import ApiService from "@/lib/api";

// The order that was made from the cart. The cart is emptied once that order is paid.
// localStorage, because a bank app can bring the buyer back in another tab.
const CART_ORDER = "cartOrder";

export const rememberCartOrder = (orderId: number) => {
  try {
    localStorage.setItem(CART_ORDER, String(orderId));
  } catch {
    // Storage is blocked. The buyer can empty the cart by hand.
  }
};

/** True once for the order that came from the cart. */
export const takeCartOrder = (orderId: number) => {
  try {
    if (localStorage.getItem(CART_ORDER) !== String(orderId)) return false;
    localStorage.removeItem(CART_ORDER);
    return true;
  } catch {
    return false;
  }
};

/** Leaves the shop for the payment page of the bank. */
export const openPaymentPage = async (orderId: number) => {
  const checkout = await ApiService.createWorldlineCheckout({ order: { id: orderId } });
  const address = checkout?.redirectUrl || checkout?.partialRedirectUrl || checkout?._links?.redirect?.href;
  if (!address) throw new Error("The payment page could not be opened. Please try again.");
  // "Back" on the payment page then shows this order, not an empty checkout that would order again.
  window.history.replaceState(null, "", `/checkout?orderId=${orderId}`);
  window.addEventListener("pageshow", (event) => event.persisted && window.location.reload());
  window.location.assign(address);
};
