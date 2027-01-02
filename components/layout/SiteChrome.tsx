"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import Header, { type ShopMenu } from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CookieBanner from "@/components/consent/CookieBanner";
import WelcomePopup from "@/components/welcome/WelcomePopup";

const HIDE_ON = ["/login", "/signup"];

export default function SiteChrome({ children, menu }: { children: React.ReactNode; menu: ShopMenu }) {
  const pathname = usePathname();
  const hideChrome = pathname ? HIDE_ON.includes(pathname) : false;

  return (
    <>
      {!hideChrome && <Header menu={menu} />}
      {children}
      {!hideChrome && <Suspense><Footer settings={menu.settings} /></Suspense>}
      <CookieBanner />
      <WelcomePopup offer={menu.welcome} />
    </>
  );
}
