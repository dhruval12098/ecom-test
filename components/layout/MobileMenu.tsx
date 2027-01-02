"use client";

import {
  ChevronRight, FileText, Flame, Heart, HelpCircle, Home, Info, Phone, RotateCcw, Shield, ShoppingCart, Star, User, X
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { DEALS } from "@/lib/catalog";

const LINKS = [
  { name: "Home", href: "/", icon: Home },
  { name: "About", href: "/about", icon: Info },
  { name: "Contact", href: "/contact", icon: Phone },
  { name: "FAQ", href: "/faq", icon: HelpCircle },
  { name: "Account", href: "/account", icon: User },
  { name: "Wishlist", href: "/wishlist", icon: Heart },
  { name: "Returns", href: "/returns", icon: RotateCcw },
  { name: "Reviews", href: "/reviews", icon: Star },
  { name: "Cart", href: "/cart", icon: ShoppingCart },
  { name: "Privacy Policy", href: "/privacy-policy", icon: Shield },
  { name: "Terms & Conditions", href: "/terms-and-conditions", icon: FileText }
];

const [HOME, ...OTHERS] = LINKS;
const DEALS_LINK = { name: "Tulsi Deals", href: DEALS.href, icon: Flame };

/** The browser's own dialog keeps the keyboard inside the menu and closes it with Escape. */
export default function MobileMenu({ isOpen, hasDeals, onClose }: { isOpen: boolean; hasDeals: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (isOpen) dialog.current?.showModal();
    else dialog.current?.close();
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <dialog
      ref={dialog}
      aria-label="Menu"
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && onClose()}
      className="menu-panel fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-80 max-w-[90vw] bg-white p-0 shadow-2xl"
    >
      <div className="h-full flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">Menu</h2>
          <button type="button" onClick={onClose} aria-label="Close menu" className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <X className="h-6 w-6" aria-hidden />
          </button>
        </div>
        <nav aria-label="Pages" className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-2">
          {(hasDeals ? [HOME, DEALS_LINK, ...OTHERS] : LINKS).map(({ name, href, icon: Icon }) => (
            <Link
              key={name}
              href={href}
              onClick={onClose}
              className="flex items-center justify-between p-4 rounded-xl hover:bg-gray-50 transition-colors group"
            >
              <span className="flex items-center gap-3 font-medium text-gray-900 group-hover:text-[#266000] transition-colors">
                <Icon className="h-5 w-5 text-gray-600 group-hover:text-[#266000]" aria-hidden />
                {name}
              </span>
              <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-[#266000]" aria-hidden />
            </Link>
          ))}
        </nav>
      </div>
    </dialog>
  );
}
