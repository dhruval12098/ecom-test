"use client";

import { LogOut, MapPin, Package, Settings, User } from "lucide-react";

export const TABS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "orders", label: "My Orders", icon: Package },
  { id: "addresses", label: "Addresses", icon: MapPin },
  { id: "settings", label: "Settings", icon: Settings }
] as const;
export type Tab = (typeof TABS)[number]["id"];

export const Initial = ({ name, className }: { name: string; className: string }) => (
  <span aria-hidden className={`rounded-full border-2 border-black bg-gray-100 flex items-center justify-center font-bold text-gray-700 shrink-0 ${className}`}>
    {(name || "U").trim().charAt(0).toUpperCase()}
  </span>
);

/** A row of tabs on a phone, a column next to the page on a computer. */
export default function AccountMenu({ tab, name, email, onTab, onLogout }: { tab: Tab; name: string; email: string; onTab: (tab: Tab) => void; onLogout: () => void }) {
  return (
    <div className="lg:col-span-1">
      <div className="lg:bg-white lg:border lg:border-black lg:rounded-2xl lg:p-6 lg:sticky lg:top-24">
        <div className="flex items-center gap-4 mb-6 p-6 border border-black rounded-2xl lg:flex-col lg:border-0 lg:border-b lg:border-gray-200 lg:rounded-none lg:p-0 lg:pb-6 lg:text-center">
          <Initial name={name} className="w-16 h-16 lg:w-20 lg:h-20 text-xl lg:text-2xl" />
          <div className="min-w-0">
            <p className="font-bold text-gray-900 break-words">{name}</p>
            <p className="text-gray-600 text-sm break-all">{email}</p>
          </div>
        </div>
        <nav aria-label="Account" className="flex lg:flex-col gap-1.5 lg:gap-2 overflow-x-auto scrollbar-hide p-1.5 lg:p-0 border border-black lg:border-0 rounded-2xl">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => onTab(id)}
              className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:px-4 lg:py-3 rounded-full lg:rounded-xl text-xs sm:text-sm lg:text-base font-semibold whitespace-nowrap transition-colors border-2 ${
                tab === id
                  ? "bg-[#266000] text-white border-[#266000] lg:bg-white lg:text-[#266000]"
                  : "text-gray-700 border-transparent hover:bg-gray-50"
              }`}
            >
              <Icon size={18} aria-hidden />
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-2 lg:gap-3 px-3 py-2 lg:px-4 lg:py-3 lg:mt-4 rounded-full lg:rounded-xl text-xs sm:text-sm lg:text-base font-semibold whitespace-nowrap text-red-700 hover:bg-red-50"
          >
            <LogOut size={18} aria-hidden />
            Logout
          </button>
        </nav>
      </div>
    </div>
  );
}
