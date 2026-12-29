"use client";

import { LogOut, MapPin, Package, Settings, User } from "lucide-react";
import { useEffect, useRef } from "react";
import { card } from "@/components/ui/styles";

export const TABS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "orders", label: "My Orders", icon: Package },
  { id: "addresses", label: "Addresses", icon: MapPin },
  { id: "settings", label: "Settings", icon: Settings }
] as const;
export type Tab = (typeof TABS)[number]["id"];

const entry = "flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold transition-colors lg:w-full lg:gap-3 lg:rounded-xl lg:py-3";

/** A row of tabs on a phone, a column next to the page on a computer. */
export default function AccountMenu({ tab, name, email, onTab, onLogout }: { tab: Tab; name: string; email: string; onTab: (tab: Tab) => void; onLogout: () => void }) {
  const row = useRef<HTMLElement>(null);

  // On a phone the row is wider than the screen: bring the open tab into sight.
  useEffect(() => {
    const open = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (row.current && open) row.current.scrollLeft = open.offsetLeft - row.current.offsetLeft - 16;
  }, [tab]);

  return (
    <div className="min-w-0 lg:sticky lg:top-24">
      <div className="mb-4 flex items-center gap-3 lg:mb-6">
        <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#266000] text-lg font-bold text-white">
          {(name || "U").trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate font-bold text-gray-900">{name}</p>
          <p className="truncate text-sm text-gray-600">{email}</p>
        </div>
      </div>
      <nav ref={row} aria-label="Account" className={`scrollbar-hide -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0 lg:flex-col lg:gap-1 lg:p-2 ${card} max-lg:rounded-none max-lg:border-0 max-lg:bg-transparent`}>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? "page" : undefined}
            onClick={() => onTab(id)}
            className={`${entry} ${
              tab === id
                ? "bg-[#266000] text-white lg:bg-[#266000]/10 lg:text-[#266000]"
                : "text-gray-700 hover:bg-gray-100 max-lg:border max-lg:border-gray-200 max-lg:bg-white"
            }`}
          >
            <Icon size={18} aria-hidden />
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={onLogout}
          className={`${entry} text-red-700 hover:bg-red-50 max-lg:border max-lg:border-gray-200 max-lg:bg-white lg:mt-1`}
        >
          <LogOut size={18} aria-hidden />
          Logout
        </button>
      </nav>
    </div>
  );
}
