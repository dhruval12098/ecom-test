import type { Metadata } from "next";
import CookieSettingsButton from "@/components/consent/CookieSettingsButton";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "What Tulsi keeps in your browser, why, and for how long.",
  alternates: { canonical: "/cookie-policy" }
};

/** Keep this list the same as what the code stores. A test compares them. */
const STORED = [
  { names: "cart, buyNowItem, wishlist", why: "The things in your cart and on your wishlist", time: "Until you remove them; “Buy Now” until you close the tab" },
  { names: "sb-…-auth-token, tulsi_forget_login", why: "Keeps you logged in, if you have an account", time: "Until you log out, or until you close the tab without “Remember me”" },
  { names: "tulsi_last_auth_method, tulsi_pending_auth_method", why: "Shows how you logged in last time", time: "Until you clear your browser" },
  { names: "tulsi_order_passes, tulsi_guest_pass, cartOrder, orderRequest", why: "Lets you open an order you placed without an account, and prevents ordering twice", time: "48 hours at most, or until you close the tab" },
  { names: "tulsi_welcome_until", why: "Remembers that you closed the welcome offer, or joined", time: "30 days after closing it, or until you clear your browser after joining" },
  { names: "tulsi_consent", why: "Remembers your cookie choice", time: "6 months" }
];
const cell = "border border-gray-300 p-3 text-left align-top";

export default function CookiePolicyPage() {
  return (
    <main className="min-h-screen bg-white py-6 md:py-10 fade-in">
      <div className="max-w-4xl mx-auto px-6 space-y-6 text-gray-700">
        <h1 className="text-3xl font-bold text-gray-900 text-center md:text-4xl">Cookie Policy</h1>
        <p>Our shop keeps a few things in your browser so that it works. We do not use advertising or tracking cookies, and we do not sell your data.</p>
        <h2 className="text-2xl font-bold text-gray-900">Necessary</h2>
        <p>These need no permission, because the shop does not work without them. They stay in your browser&apos;s own storage.</p>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="What we keep">
          <table className="w-full text-sm border-collapse">
            <thead><tr>{["Name", "Why", "How long"].map((title) => <th key={title} scope="col" className={`${cell} bg-gray-50 text-gray-900`}>{title}</th>)}</tr></thead>
            <tbody>{STORED.map(({ names, why, time }) => <tr key={names}><td className={`${cell} break-words`}>{names}</td><td className={cell}>{why}</td><td className={cell}>{time}</td></tr>)}</tbody>
          </table>
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Only with your permission</h2>
        <p>The map on our contact page comes from Google Maps. Google then receives your IP address and may set its own cookies. The map only loads after you allow it.</p>
        <h2 className="text-2xl font-bold text-gray-900">Pages of others</h2>
        <p>You pay on the page of our payment provider Worldline, and you can log in with Google. On those pages their own cookie rules apply.</p>
        <h2 className="text-2xl font-bold text-gray-900">Change your choice</h2>
        <p>You can change your choice at any time.</p>
        <CookieSettingsButton className="rounded-lg bg-[#173A00] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#266000]" />
      </div>
    </main>
  );
}
