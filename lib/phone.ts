const digitsOf = (value: string) => value.replace(/\D/g, "");

/**
 * Digits with the country code in front, or "" when it is not a phone number.
 * A number without "+" or "00" is a Belgian one.
 */
const toInternational = (value: string) => {
  const text = value.trim();
  const digits = digitsOf(text);
  if (text.startsWith("+")) return digits.replace(/^320/, "32");
  if (digits.startsWith("00")) return digits.slice(2).replace(/^320/, "32");
  if (digits.startsWith("32") && digits.length >= 10) return digits.replace(/^320/, "32");
  return digits ? `32${digits.replace(/^0/, "")}` : "";
};

export const isValidPhone = (value: string) => {
  const digits = toInternational(value);
  // Belgium: 8 digits for a landline, 9 for a mobile number.
  return digits.startsWith("32") ? /^32\d{8,9}$/.test(digits) : /^[1-9]\d{7,14}$/.test(digits);
};

/** "0470123456" becomes "+32 470 12 34 56". A number that is not complete stays as it was typed. */
export const formatPhone = (value: string) => {
  if (!isValidPhone(value)) return value.trim();
  const digits = toInternational(value);
  if (!digits.startsWith("32")) return `+${digits}`;
  const rest = digits.slice(2);
  const area = rest.length === 9 ? 3 : /^[2349]/.test(rest) ? 1 : 2;
  return `+32 ${rest.slice(0, area)} ${rest.slice(area).replace(/^(\d{3})(?=\d{4}$)/, "$1 ").replace(/(\d{2})(?=(\d{2})+$)/g, "$1 ")}`;
};

export const PHONE_HELP = "For example 0470 12 34 56, or a number with its country code such as +31 6 12345678.";
