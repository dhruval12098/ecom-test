import { saveGuestPass } from "@/lib/apiAuth";
import { type Data, forgetOwn, readOwn, send } from "./client";

/** Sends a change. What was read before it may be old, also when the answer got lost. */
const change = (...request: Parameters<typeof send>) => send(...request).finally(forgetOwn);

/** Creates or updates the profile of the logged-in customer. */
export const upsertCustomer = async (profile: object) => (await change("POST", "/api/customers", profile)).data ?? null;
export const getCustomerProfile = async (authUserId?: string | null) =>
  authUserId ? readOwn(`profile-${authUserId}`, async () => (await send("GET", "/api/customers/profile")).data ?? null) : null;

/** A copy of everything the shop keeps about the logged-in customer. */
export const getMyData = async (): Promise<Data> => (await send("GET", "/api/customers/me/data")).data;
export const deleteMyAccount = () => change("DELETE", "/api/customers/me");

const ADDRESSES = "/api/customer-addresses";
export const getCustomerAddresses = async (customerId: number | string): Promise<Data[]> =>
  readOwn(`addresses-${customerId}`, async () => (await send("GET", `${ADDRESSES}?customerId=${encodeURIComponent(customerId)}`)).data || []);
export const createCustomerAddress = async (address: object) => (await change("POST", ADDRESSES, address)).data ?? null;
export const updateCustomerAddress = async (id: number | string, address: object) =>
  (await change("PUT", `${ADDRESSES}/${id}`, address)).data ?? null;
export const deleteCustomerAddress = (id: number | string, customerId: number | string) =>
  change("DELETE", `${ADDRESSES}/${id}?customerId=${encodeURIComponent(customerId)}`);
export const setDefaultCustomerAddress = async (id: number | string, customerId: number | string) =>
  (await change("POST", `${ADDRESSES}/${id}/default`, { customerId })).data ?? null;

/** Guests prove their email address with a code before they see their orders. */
export const requestGuestOrdersOtp = async (email: string) => (await send("POST", "/api/guest-orders/request-otp", { email }, {})).data ?? null;
export const verifyGuestOrdersOtp = async (answer: { email: string; code: string }): Promise<Data[]> => {
  const { data, accessToken } = await send("POST", "/api/guest-orders/verify", answer, {});
  saveGuestPass(accessToken);
  return data || [];
};
