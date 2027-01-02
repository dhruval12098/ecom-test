'use client';

import { useEffect, useState } from 'react';
import { MapPin, ShoppingCart, User, ChevronDown, Menu } from 'lucide-react';
import Link from 'next/link';
import SearchSuggestions from '@/components/SearchSuggestions';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import ProductImage from '@/components/common/ProductImage';
import AnnouncementBar, { type Announcement } from '@/components/layout/AnnouncementBar';
import ShopLogo from '@/components/layout/ShopLogo';
import MobileMenu from '@/components/layout/MobileMenu';
import type { WelcomeOffer } from '@/components/welcome/WelcomePopup';
import ApiService from '@/lib/api';
import { DEALS } from '@/lib/catalog';

interface Subcategory {
  id: number;
  name: string;
  slug: string;
  image?: string | null;
}

interface Category {
  id: number;
  name: string;
  slug: string;
  image?: string | null;
  subcategories: Subcategory[];
  isSpecial?: boolean;
  /** A page with its own address, such as Tulsi Deals. */
  href?: string;
}

/** What every page needs at the top and the bottom. The server loads it once for all visitors. */
export interface ShopMenu {
  categories: Category[];
  specialCategories: Category[];
  /** Whether any product has a discount now. */
  hasDeals?: boolean;
  welcome?: WelcomeOffer | null;
  announcement: Announcement | null;
  settings: { logo_url?: string | null; [field: string]: unknown } | null;
}

const ICON = 'relative p-2 -m-2 hover:text-gray-600 transition-colors';

export default function Header({ menu }: { menu: ShopMenu }) {
  const { categories, announcement } = menu;
  const specialCategories = menu.specialCategories.map((category) => ({ ...category, isSpecial: true }));
  const [showAll, setShowAll] = useState(false);
  const [columnsPerRow, setColumnsPerRow] = useState(6);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [place, setPlace] = useState<{ userId: string; text: string } | null>(null);
  const count = useCart().getTotalItems();
  const userId = useAuth().user?.id;

  // The place belongs to one customer, so after logging out it is the general one again.
  const deliveryLocation = place && place.userId === userId ? place.text : 'Belgium';

  useEffect(() => {
    if (!userId) return;
    const load = async () => {
      const profile = await ApiService.getCustomerProfile(userId);
      if (!profile?.id) return;
      const addresses = await ApiService.getCustomerAddresses(profile.id);
      const { city, country } = addresses.find((address) => address.is_default) || addresses[0] || {};
      const text = [city, country].filter(Boolean).join(', ');
      if (text) setPlace({ userId, text });
    };
    // Only a hint in the header, so without an answer it keeps the general one.
    load().catch(() => {});
  }, [userId]);

  const navCategories: Category[] = [
    ...(menu.hasDeals ? [{ id: 0, slug: 'tulsi-deals', subcategories: [], ...DEALS }] : []),
    ...specialCategories,
    ...categories
  ];
  const totalRows = Math.ceil(navCategories.length / columnsPerRow);
  const displayedCategories = showAll ? navCategories : navCategories.slice(0, 12);
  // Two rows: 10 on a phone, 8 and 10 on a tablet, 12 on a computer. The style decides, so that the menu does not jump while loading.
  const hideOn = (index: number) => (showAll || index < 8 ? '' : index < 10 ? 'sm:max-md:hidden' : 'max-lg:hidden');

  useEffect(() => {
    const updateColumns = () => setColumnsPerRow([640, 768, 1024].filter((width) => window.innerWidth >= width).length + 3);
    updateColumns();
    window.addEventListener('resize', updateColumns);
    return () => window.removeEventListener('resize', updateColumns);
  }, []);

  const open = (key: string) => {
    if (window.innerWidth >= 640) setOpenDropdown(key);
  };

  return (
    <>
      <header className="w-full font-sans">
        <AnnouncementBar announcement={announcement} />

        <div className="bg-white border-b">
          <div className="max-w-7xl mx-auto px-4 py-3 sm:py-5 relative z-40 flex items-center gap-4 sm:gap-10">
            <Link href="/" className="shrink-0 h-12 sm:h-15">
              <ShopLogo src={menu.settings?.logo_url} />
            </Link>
            <div className="hidden sm:flex items-center gap-2 text-sm text-gray-700">
              <MapPin size={16} aria-hidden />
              <div>
                <div className="text-xs text-gray-600">Delivery to</div>
                <div className="font-semibold">{deliveryLocation}</div>
              </div>
            </div>
            {/* On a phone a short field next to the cart. Its list is as wide as the screen. */}
            <div className="ml-auto min-w-0 max-w-48 flex-1 sm:ml-0 sm:max-w-none">
              <SearchSuggestions />
            </div>
            <div className="flex shrink-0 items-center gap-5 text-gray-900 sm:gap-6">
              <Link href="/cart" aria-label={count ? `Cart, ${count} items` : 'Cart'} className={ICON}>
                <ShoppingCart className="size-6 sm:size-5" aria-hidden />
                {count > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs font-bold rounded-full h-5 min-w-5 px-1 flex items-center justify-center shadow-lg">
                    {count}
                  </span>
                )}
              </Link>
              {/* Not fetched ahead: that page brings the whole login library along. */}
              <Link href="/account" prefetch={false} aria-label="Account" className={ICON}>
                <User className="size-6 sm:size-5" aria-hidden />
              </Link>
              <button type="button" onClick={() => setMobileMenuOpen(true)} aria-label="Open menu" aria-haspopup="dialog" className={ICON}>
                <Menu className="size-6 sm:size-5" aria-hidden />
              </button>
            </div>
          </div>
        </div>

        <nav aria-label="Categories" className="relative bg-[#266000]">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="grid grid-cols-5 gap-x-3 gap-y-2 text-white text-[11px] font-medium sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-2 sm:text-[12px]">
              {displayedCategories.map((item, index) => {
                  const navKey = `${item.isSpecial ? "special:" : ""}${item.slug}`;
                  const baseHref = item.href ?? (item.isSpecial ? `/special/${item.slug}` : `/${item.slug}`);
                  return (
                    <div 
                      key={navKey}
                      className={`relative ${hideOn(index)}`}
                      onMouseEnter={() => open(navKey)}
                      onMouseLeave={() => setOpenDropdown(null)}
                      onFocus={() => open(navKey)}
                      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpenDropdown(null)}
                      onKeyDown={(event) => event.key === 'Escape' && setOpenDropdown(null)}
                    >
                      <Link 
                        href={baseHref}
                        className="flex items-center justify-center gap-1 cursor-pointer hover:text-gray-300 transition-colors py-0.5 font-medium sm:justify-start"
                        title={item.name}
                      >
                        <span className="font-semibold whitespace-normal break-words text-center sm:text-left">
                          {item.name}
                        </span>
                        {!item.href && (
                          <span className="hidden sm:inline-block">
                            <ChevronDown size={10} />
                          </span>
                        )}
                      </Link>
                      
                      {/* Dropdown Menu */}
                      {openDropdown === navKey && item.subcategories.length > 0 && (
                        <div 
                          className="absolute top-full left-0 w-48 bg-white rounded-lg shadow-xl z-50 border border-gray-200 hidden sm:block"
                        >
                          <div className="p-1.5">
                            <div className="text-gray-900 text-xs font-semibold mb-1.5 border-b pb-1.5">{item.name}</div>
                            <div className="grid grid-cols-1 gap-0.5 max-h-60 overflow-y-auto">
                              {item.subcategories.map((subcat) => (
                                <Link
                                  key={subcat.id}
                                  href={`${baseHref}/${subcat.slug}`}
                                  onClick={() => setOpenDropdown(null)}
                                  className="flex items-center gap-2 p-1 rounded-md hover:bg-gray-100 transition-colors group"
                                >
                                  {subcat.image && (
                                    <div className="w-6 h-6 rounded overflow-hidden flex-shrink-0 bg-gray-100">
                                      <ProductImage src={subcat.image} alt="" sizes="24px" />
                                    </div>
                                  )}
                                  <span className="text-xs text-gray-700 group-hover:text-green-700 transition-colors">
                                    {subcat.name}
                                  </span>
                                </Link>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
            {totalRows > 2 && (
              <div className="mt-3 text-center">
                <button
                  type="button"
                  aria-expanded={showAll}
                  onClick={() => setShowAll(!showAll)}
                  className="text-white text-xs hover:text-gray-300 transition-colors underline"
                >
                  {showAll ? 'Show Less' : 'More Categories'}
                </button>
              </div>
            )}
          </div>
        </nav>
      </header>
      <MobileMenu hasDeals={Boolean(menu.hasDeals)} isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
    </>
  );
}
