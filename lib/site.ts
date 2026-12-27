/** The public address of the shop. Set NEXT_PUBLIC_SITE_URL in Vercel to the real domain. */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
).replace(/\/+$/, "");

/** JSON for a <script> tag. "<" is escaped, so a product text can never end the tag. */
export const toJsonLd = (data: object) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
