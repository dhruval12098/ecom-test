import { FaUniversity } from 'react-icons/fa';
import { SiVisa, SiMastercard, SiPaypal, SiApplepay, SiGooglepay } from 'react-icons/si';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import CookieSettingsButton from '@/components/consent/CookieSettingsButton';

type Settings = Record<string, unknown> | null;

const Footer = ({ settings }: { settings: Settings }) => {
  const text = (key: string) => String(settings?.[key] || "").trim();
  const contact = [text("phone"), text("support_email"), text("vat_number") && `VAT: ${text("vat_number")}`].filter(Boolean);
  const address = text("address").split("\n").filter(Boolean);

  return (
    <footer className="bg-[#266000] text-white rounded-t-3xl">
      {/* Main Footer Content */}
      <div className="w-full px-4 md:px-8 lg:px-16 py-8 md:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
          {/* Brand Section - Takes more space */}
          <div className="lg:col-span-4">
            <h2 className="text-2xl font-bold mb-3">Tulsi | Indian Grocery</h2>
            <p className="text-gray-100 text-sm leading-relaxed">
              Tulsi is a Belgium-based Indian grocery store bringing the taste of India to your kitchen.
            </p>
          </div>

          {/* Right Side - All other sections */}
          <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-6">
            {/* Company Section */}
            <div>
              <h3 className="text-xl font-semibold mb-6">Company</h3>
              <ul className="space-y-4">
                <li>
                  <Link href="/about" className="text-gray-100 hover:text-white transition-colors duration-200 text-sm inline-flex items-center gap-2 group">
                    <span>About Us</span>
                    <ArrowUpRight className="w-3 h-3 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200" />
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-gray-100 hover:text-white transition-colors duration-200 text-sm inline-flex items-center gap-2 group">
                    <span>Contact Us</span>
                    <ArrowUpRight className="w-3 h-3 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Customer Services Section */}
            <div>
              <h3 className="text-xl font-semibold mb-6">Customer Services</h3>
              <ul className="space-y-4">
                <li>
                  <Link href="/account" className="text-gray-100 hover:text-white transition-colors duration-200 text-sm">
                    My Account
                  </Link>
                </li>
                <li>
                  <Link href="/wishlist" className="text-gray-100 hover:text-white transition-colors duration-200 text-sm">
                    Wishlist
                  </Link>
                </li>
                <li>
                  <Link href="/account?tab=orders" className="text-gray-100 hover:text-white transition-colors duration-200 text-sm">
                    Track Your Order
                  </Link>
                </li>
                <li>
                  <Link href="/returns" className="text-gray-100 hover:text-white transition-colors duration-200 text-sm">
                    Return
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="text-gray-100 hover:text-white transition-colors duration-200 text-sm">
                    FAQ
                  </Link>
                </li>
              </ul>
            </div>

            {/* Our Information Section */}
            <div>
              <h3 className="text-xl font-semibold mb-6">Our Information</h3>
              <ul className="space-y-4">
                <li>
                  <Link href="/privacy-policy" className="text-gray-100 hover:text-white transition-colors duration-200 text-sm">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link href="/terms-and-conditions" className="text-gray-100 hover:text-white transition-colors duration-200 text-sm">
                    Terms & Conditions
                  </Link>
                </li>
                <li>
                  <Link href="/returns" className="text-gray-100 hover:text-white transition-colors duration-200 text-sm">
                    Return Policy
                  </Link>
                </li>
                <li>
                  <Link href="/shipping-delivery-policy" className="text-gray-100 hover:text-white transition-colors duration-200 text-sm">
                    Shipping & Delivery Policy
                  </Link>
                </li>
                <li>
                  <Link href="/cookie-policy" className="text-gray-100 hover:text-white transition-colors duration-200 text-sm">
                    Cookie Policy
                  </Link>
                </li>
                <li>
                  <CookieSettingsButton className="text-gray-100 hover:text-white transition-colors duration-200 text-sm" />
                </li>
              </ul>
            </div>

            {/* Contact Info Section */}
            <div>
              <h3 className="text-xl font-semibold mb-6">Contact Info</h3>
              <ul className="space-y-4 text-gray-100 text-sm">
                {contact.map((line) => <li key={line}>{line}</li>)}
                {address.length > 0 && (
                  <li className="leading-relaxed">{address.map((line) => <div key={line}>{line}</div>)}</li>
                )}
              </ul>
              
              {/* Secure Payment Section */}
              <div className="mt-5">
                <h3 className="text-sm font-semibold mb-4">Pay securely with</h3>
                <div className="flex gap-2 flex-wrap items-center">
                  <div className="bg-white rounded px-2.5 py-1.5">
                    <SiMastercard title="Mastercard" className="text-red-600 text-2xl" />
                  </div>
                  <div className="bg-white rounded px-2.5 py-1.5">
                    <SiVisa title="Visa" className="text-blue-600 text-2xl" />
                  </div>
                  <div className="bg-white rounded px-2.5 py-1.5">
                    <SiPaypal title="PayPal" className="text-blue-700 text-2xl" />
                  </div>
                  <div className="bg-white rounded px-2.5 py-1.5">
                    <SiApplepay title="Apple Pay" className="text-gray-900 text-2xl" />
                  </div>
                  <div className="bg-white rounded px-2.5 py-1.5">
                    <SiGooglepay title="Google Pay" className="text-gray-900 text-2xl" />
                  </div>
                  <div className="bg-white rounded px-2.5 py-1.5 flex items-center gap-1.5">
                    <FaUniversity className="text-gray-900 text-lg" />
                    <span className="text-[10px] font-semibold text-gray-900">Bank transfer</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar - Black Background */}
      <div className="bg-white py-5 px-4 md:px-8 lg:px-16">
        <div className="text-center">
          <p className="text-black text-sm font-medium">
            Copyright © {new Date().getFullYear()} Tulsi. All Rights Reserved.
          </p>
          <p className="mt-1 text-xs text-gray-600">
            Some product photos: <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener noreferrer" className="underline">Open Food Facts</a> contributors (cropped),{' '}
            <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer" className="underline">CC BY-SA 3.0</a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
