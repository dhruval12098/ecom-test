import { isValidPhone, PHONE_HELP } from "./phone.ts";

export const EMPTY_FORM = {
  firstName: "", lastName: "", email: "", phone: "",
  street: "", houseNumber: "", apartment: "", postalCode: "", city: "", region: "", country: "Belgium",
  company: "", vatNumber: "", deliveryNotes: "",
  marketingConsent: false, termsAccepted: false, saveAddress: false, hasBusiness: false
};
export type CheckoutForm = typeof EMPTY_FORM;
export type FormErrors = Partial<Record<keyof CheckoutForm, string>>;

export const COUNTRIES = [
  "Belgium", "Netherlands", "Germany", "France", "Spain", "Italy", "Austria", "Switzerland", "United Kingdom",
  "Ireland", "Portugal", "Sweden", "Norway", "Denmark", "Finland", "India"
];

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const missing = (form: CheckoutForm, fields: Array<[keyof CheckoutForm, string]>): FormErrors =>
  Object.fromEntries(fields.filter(([field]) => !String(form[field]).trim()).map(([field, name]) => [field, `Enter your ${name}.`]));

export const checkPersonal = (form: CheckoutForm): FormErrors => ({
  ...(isEmail(form.email) ? {} : { email: "Enter a valid email like name@example.com." }),
  ...(isValidPhone(form.phone) ? {} : { phone: `Enter a valid phone number. ${PHONE_HELP}` }),
  ...missing(form, [["firstName", "first name"], ["lastName", "last name"], ["email", "email address"], ["phone", "phone number"]])
});

export const checkDelivery = (form: CheckoutForm, isPickup: boolean): FormErrors => ({
  ...(isPickup ? {} : missing(form, [["street", "street"], ["postalCode", "postal code"], ["city", "city"], ["country", "country"]])),
  ...(form.termsAccepted ? {} : { termsAccepted: "Accept the Terms & Conditions and Privacy Policy to continue." })
});

const splitName = (name?: string | null) => {
  const [first = "", ...rest] = String(name || "").trim().split(/\s+/);
  return { firstName: first, lastName: rest.join(" ") };
};

export interface SavedAddress {
  id: number;
  label?: string | null;
  full_name: string;
  phone: string;
  street: string;
  house?: string | null;
  apartment?: string | null;
  city: string;
  region?: string | null;
  postal_code: string;
  country: string;
  is_default: boolean;
}

export const fromAddress = (address: SavedAddress, form: CheckoutForm): CheckoutForm => {
  const { firstName, lastName } = splitName(address.full_name);
  return {
    ...form,
    firstName: firstName || form.firstName,
    lastName: lastName || form.lastName,
    phone: address.phone || form.phone,
    street: address.street || "",
    houseNumber: address.house || "",
    apartment: address.apartment || "",
    postalCode: address.postal_code || "",
    city: address.city || "",
    region: address.region || "",
    country: address.country || "Belgium"
  };
};

/** Fills in what is known about the customer, but never over something that was typed. */
export const fromProfile = (profile: { full_name?: string | null; email?: string | null; phone?: string | null }, form: CheckoutForm) => {
  const { firstName, lastName } = splitName(profile.full_name);
  return {
    ...form,
    firstName: form.firstName || firstName,
    lastName: form.lastName || lastName,
    email: form.email || profile.email || "",
    phone: form.phone || profile.phone || ""
  };
};

const fullName = (form: CheckoutForm) => `${form.firstName} ${form.lastName}`.trim();
const orNull = (value: string) => value.trim() || null;

export const toAddress = (form: CheckoutForm, customerId: number) => ({
  customerId,
  full_name: fullName(form),
  phone: form.phone,
  street: form.street,
  house: form.houseNumber,
  apartment: form.apartment,
  city: form.city,
  region: form.region,
  postal_code: form.postalCode,
  country: form.country
});

export const toOrderDetails = (form: CheckoutForm, { isPickup, shopAddress }: { isPickup: boolean; shopAddress?: string | null }) => ({
  customer_name: fullName(form),
  customer_email: form.email.trim(),
  customer_phone: form.phone,
  address_country: form.country,
  ...(isPickup
    ? { address_street: orNull(shopAddress || "") }
    : {
        address_street: form.street.trim(),
        address_house: orNull(form.houseNumber),
        address_apartment: orNull(form.apartment),
        address_city: form.city.trim(),
        address_region: orNull(form.region),
        address_postal_code: form.postalCode.trim()
      }),
  delivery_notes: orNull(form.deliveryNotes),
  company_name: form.hasBusiness ? orNull(form.company) : null,
  vat_number: form.hasBusiness ? orNull(form.vatNumber) : null,
  marketing_consent: form.marketingConsent
});

export const addressLine = (form: CheckoutForm) =>
  [`${form.street} ${form.houseNumber}`, form.apartment, `${form.postalCode} ${form.city}`, form.region, form.country]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");

type ShopTime = { hour: number; minute: number; meridiem: string };
export type ShopSettings = {
  store_name?: string | null;
  address?: string | null;
  support_email?: string | null;
  phone?: string | null;
  delivery_schedule_enabled?: boolean | null;
  order_accept_days?: string[] | null;
  delivery_days?: string[] | null;
  delivery_time_blocks?: { from?: ShopTime; to?: ShopTime } | null;
} | null;

/** The delivery times from the admin, as lines of text. */
export const scheduleLines = (settings: ShopSettings): string[] => {
  if (!settings?.delivery_schedule_enabled) return [];
  const accept = settings.order_accept_days ?? [];
  const deliver = settings.delivery_days?.length ? settings.delivery_days : accept;
  const { from, to } = settings.delivery_time_blocks ?? {};
  const time = ({ hour, minute, meridiem }: ShopTime) => `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${meridiem}`;
  return [
    `Order acceptance: ${accept.join(", ") || "Daily"}`,
    `Delivery days: ${deliver.join(", ") || "Daily"}`,
    ...(from && to ? [`Delivery window: ${time(from)} - ${time(to)}`] : [])
  ];
};
